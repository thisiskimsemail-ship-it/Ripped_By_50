// Sends push notifications. Runs on Supabase (an "edge function").
//
// The app calls this right after a session, reaction or comment is saved:
//   { kind: 'activity', id }           -> tells the rest of the group
//   { kind: 'reaction', target_kind, target_id, reaction } -> tells the post's owner
//   { kind: 'comment', id }            -> tells the post's owner
//   { kind: 'message', id }            -> tells the rest of the group (chat)
//   { kind: 'milestone', days }      -> tells the rest of the group ("Tell Kate")
//   { kind: 'quest' }                  -> tells the rest of the group this week's side quest is done
//   { kind: 'test' }                   -> sends a test to the caller's own phones
//
// It never trusts the caller. It looks the row up itself, checks the caller
// made it, works out who is allowed to hear about it (same group only),
// skips anyone muted or in quiet hours, and never sends the same thing twice.
//
// Secrets (set in Supabase, never in the repo): VAPID_PRIVATE_KEY.
// Also needs VAPID_PUBLIC_KEY and VAPID_SUBJECT (a mailto: or https: contact).

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { cheerIfEveryoneMoved, chetTellsGroups } from '../_shared/chet-chat.ts';
import { COACH, chatKey, chatMessage, commented, friendLogged, reacted, shouldNotify, wantsNews, type NewsKind, type Push, friendMilestone, MILESTONE_DAYS, localDay } from '../_shared/rules.ts';
import { questDone, questForWeek } from '../_shared/quests.ts';
import { BADGE_IDS, badgeChatLine, type BadgeId } from '../_shared/badges.ts';
import { deliver, groupmates, setUpPush, tell } from '../_shared/send.ts';

const cors = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
	if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

	const keys = setUpPush();
	if (!keys.ok) return json(keys, 503);

	const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
		auth: { persistSession: false }
	});

	// Who is calling?
	const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /i, '');
	const { data: auth } = await admin.auth.getUser(token);
	const caller = auth?.user?.id;
	if (!caller) return json({ error: 'Not signed in' }, 401);

	let input: Record<string, unknown>;
	try {
		input = await req.json();
	} catch {
		return json({ error: 'Bad request' }, 400);
	}

	// "Send a test" on the Me screen: straight to the caller's own phones.
	if (input.kind === 'test') {
		const sent = await deliver(admin, caller, {
			title: COACH.name,
			icon: COACH.icon,
			body: 'Testing, testing. It works. The couch has been informed.',
			url: '/',
			tag: 'test'
		}, { keep: false });
		return json({ sent });
	}

	const { data: me } = await admin.from('profiles').select('display_name, time_zone').eq('id', caller).single();
	const name = me?.display_name || 'Someone';
	const n = Math.floor(Math.random() * 1000);

	// Chat: one buzz per person per unread stretch, not one per message.
	if (input.kind === 'message' && typeof input.id === 'string' && UUID.test(input.id)) {
		const { data: m } = await admin.from('messages').select('id, group_id, user_id, body, photo_path, created_at').eq('id', input.id).maybeSingle();
		if (!m || m.user_id !== caller) return json({ error: 'Not found' }, 404);
		if (Date.now() - new Date(m.created_at).getTime() > 60 * 60 * 1000) return json({ sent: 0, skipped: 'old' });
		const { data: members } = await admin.from('group_members').select('user_id').eq('group_id', m.group_id).neq('user_id', caller);
		const ids = (members ?? []).map((x) => x.user_id);
		if (!ids.length) return json({ sent: 0 });
		const [{ data: people }, { data: reads }] = await Promise.all([
			admin.from('profiles').select('id, muted, time_zone, quiet_start, quiet_end, notify_level').in('id', ids),
			admin.from('chat_reads').select('user_id, last_read_at').eq('group_id', m.group_id).in('user_id', ids)
		]);
		const push = chatMessage({ name, body: m.body, hasPhoto: !!m.photo_path, groupId: m.group_id });
		const now = new Date();
		let sent = 0;
		for (const person of people ?? []) {
			// Muted or in quiet hours: dropped, and it doesn't use up their one buzz.
			if (!shouldNotify(person, now) || !wantsNews(person.notify_level, 'chat')) continue;
			const lastRead = reads?.find((r) => r.user_id === person.id)?.last_read_at ?? null;
			const { error: dup } = await admin.from('notifications_sent').insert({ key: chatKey(m.group_id, person.id, lastRead) });
			if (dup) continue;
			sent += await deliver(admin, person.id, push, { keep: false });
		}
		return json({ sent });
	}

	// Work out what happened, who should hear, and a key so it's sent once.
	let key: string;
	let recipients: string[];
	let build: (gentle: boolean) => Push;
	// Something for Chet to say in the group chat as well, once per group.
	let inChat: { key: string; body: string } | null = null;
	let loggedToday = false;

	if (input.kind === 'activity' && typeof input.id === 'string' && UUID.test(input.id)) {
		const { data: a } = await admin.from('activities').select('id, user_id, type, minutes, created_at').eq('id', input.id).maybeSingle();
		if (!a || a.user_id !== caller) return json({ error: 'Not found' }, 404);
		// Old sessions synced late aren't news.
		if (Date.now() - new Date(a.created_at).getTime() > 12 * 60 * 60 * 1000) return json({ sent: 0, skipped: 'old' });
		key = `activity:${a.id}`;
		recipients = await groupmates(admin, caller);
		build = (gentle) => friendLogged({ name, minutes: a.minutes, type: a.type, gentle, activityId: a.id }, n);
		loggedToday = true;
	} else if (
		input.kind === 'reaction' &&
		typeof input.target_kind === 'string' &&
		typeof input.target_id === 'string' &&
		typeof input.reaction === 'string'
	) {
		const { data: r } = await admin
			.from('reactions')
			.select('target_kind, target_id, owner_id, kind')
			.eq('target_kind', input.target_kind)
			.eq('target_id', input.target_id)
			.eq('user_id', caller)
			.eq('kind', input.reaction)
			.maybeSingle();
		if (!r) return json({ error: 'Not found' }, 404);
		key = `reaction:${r.target_kind}:${r.target_id}:${caller}:${r.kind}`;
		recipients = r.owner_id === caller ? [] : (await groupmates(admin, caller)).filter((id) => id === r.owner_id);
		build = () => reacted({ name, kind: r.kind, targetKind: r.target_kind, targetId: r.target_id }, n);
	} else if (input.kind === 'milestone' && typeof input.days === 'number' && (MILESTONE_DAYS as readonly number[]).includes(input.days)) {
		const days = input.days;
		// A quick sanity check: they must have logged on at least that many days.
		const { data: acts } = await admin.from('activities').select('date').eq('user_id', caller).limit(2000);
		if (new Set((acts ?? []).map((a) => a.date)).size < days) return json({ error: 'Not yet' }, 400);
		key = `milestone:${caller}:${days}:${new Date().toISOString().slice(0, 10)}`;
		recipients = await groupmates(admin, caller);
		build = (gentle) => friendMilestone({ name, days, gentle }, n);
		inChat = { key: `milestone:${caller}:${days}`, body: friendMilestone({ name, days, gentle: false }, n).body };
	} else if (input.kind === 'quest') {
		// The server works out which quest is on. It is sent once per group per week.
		const today = localDay(new Date(), me?.time_zone || 'Australia/Melbourne');
		const { data: mine } = await admin.from('group_members').select('group_id').eq('user_id', caller);
		const groups = (mine ?? []).map((g) => g.group_id);
		const { data: seasons } = groups.length ? await admin.from('seasons').select('group_id, start_date, end_date').in('group_id', groups) : { data: [] };
		const season = (seasons ?? []).find((s) => s.start_date <= today && today <= s.end_date);
		const q = questForWeek(season, today);
		if (!season || !q) return json({ sent: 0, skipped: 'no quest' });
		key = `quest-done:${season.group_id}:${q.weekStart}`;
		recipients = await groupmates(admin, caller);
		build = () => questDone(q.quest, { weekStart: q.weekStart });
		inChat = { key: `quest-done:${q.weekStart}`, body: q.quest.done };
	} else if (input.kind === 'badge' && typeof input.id === 'string' && (BADGE_IDS as string[]).includes(input.id) && input.id !== 'streak' && [1, 2, 3].includes(input.level as number)) {
		// A new badge level: Chet mentions it in the group chat, once ever. No push.
		// The words are fixed ones; only the badge and the level come from the phone.
		const body = badgeChatLine({ who: name, id: input.id as BadgeId, level: input.level as number }, n);
		if (!body) return json({ error: 'Bad request' }, 400);
		// A quick sanity check: nobody has a badge before they have logged anything.
		const { count } = await admin.from('activities').select('id', { count: 'exact', head: true }).eq('user_id', caller);
		if (!count) return json({ error: 'Not yet' }, 400);
		await chetTellsGroups(admin, caller, `badge:${caller}:${input.id}:${input.level}`, body);
		return json({ sent: 0, chat: true });
	} else if (input.kind === 'comment' && typeof input.id === 'string' && UUID.test(input.id)) {
		const { data: c } = await admin.from('comments').select('id, user_id, owner_id, body').eq('id', input.id).maybeSingle();
		if (!c || c.user_id !== caller) return json({ error: 'Not found' }, 404);
		key = `comment:${c.id}`;
		recipients = c.owner_id === caller ? [] : (await groupmates(admin, caller)).filter((id) => id === c.owner_id);
		build = () => commented({ name, body: c.body, commentId: c.id }, n);
	} else {
		return json({ error: 'Bad request' }, 400);
	}

	// The friends get their own copy under the bell from `tell` below, so the chat copy is only for the person themselves.
	if (inChat) await chetTellsGroups(admin, caller, inChat.key, inChat.body, { skip: recipients });
	if (loggedToday) await cheerIfEveryoneMoved(admin, caller, localDay(new Date(), me?.time_zone || 'Australia/Melbourne'));
	return json(await tell(admin, key, recipients, build, input.kind as NewsKind));
});

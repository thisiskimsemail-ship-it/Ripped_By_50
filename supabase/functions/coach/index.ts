// AI Coach Chet. Writes Chet's line of the day for the person who is asking.
// Runs on Supabase (an "edge function"). The app calls it when Home opens:
//   { facts: {...} }                -> today's line for the caller
//   { facts: {...}, sample: true }  -> a try-out line (small separate allowance)
//   { facts: {...}, comment: { kind: 'activity', id } } -> Chet may comment on that session
//   { comment: { kind: 'fit', id } }                    -> Chet hypes that fit check (written lines)
//   { facts: {...}, chat: id }      -> Chet answers that chat message, in the chat.
//                                      Only if the caller wrote it, it names Chet, and
//                                      everyone in the group has AI Chet switched on.
//
// What it will and won't do:
// - Only for someone signed in, who has switched AI Chet on for themselves.
// - Never in a tough week, with roast level Off, or on Christmas or New
//   Year's Day. Those keep the written lines.
// - At most AI_LINES_PER_DAY lines per person per day. A line is written
//   once per kind of day (not yet, started, done, rest) and then reused.
// - The app sends numbers only; they are checked and clamped. Names come
//   from the database, and a friend is only mentioned if they have switched
//   AI Chet on too.
// - Every line is checked before it is returned. If it fails, or anything
//   goes wrong, the answer is { line: null } and the app keeps its written line.
//
// Secret (set in Supabase, never in the repo): ANTHROPIC_API_KEY.

import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2';
import {
	ANGLES,
	AI_CHAT_REPLIES_PER_DAY,
	CHET_COMMENT_SYSTEM,
	COMMENT_MAX,
	COMMENTS_PER_DAY,
	LIGHT_MOMENT_CHANCE,
	commentPrompt,
	momentsFor,
	AI_LINES_PER_DAY,
	AI_MODEL,
	AI_SAMPLES_PER_DAY,
	CHAT_REPLY_MAX,
	CHET_CHAT_SYSTEM,
	CHET_SYSTEM,
	chatPrompt,
	checkLine,
	cleanFacts,
	dogNames,
	factsText,
	mentionsChet,
	plainName,
	type CoachFacts
	LONG_COMMENT_MINUTES,
} from '../_shared/coach-ai.ts';
import { chetSays } from '../_shared/chet-chat.ts';
import { marthaComment } from '../_shared/martha-tips.ts';
import { mondayOf, questForWeek } from '../_shared/quests.ts';
import {
	BIG_MOMENTS,
	CHAT_CAP,
	CHAT_FALLBACK,
	CHAT_GENTLE,
	FIT_CHECK_COMMENTS,
	SESSION_COMMENTS,
	SESSION_COMMENTS_GENTLE,
	isGentle,
	localDay,
	occasionOn,
	pickFrom,
	type Moment
} from '../_shared/rules.ts';

const cors = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One question to the model. Returns what it wrote (text is null if it stopped early), or null on a fault. */
async function askModel(key: string, system: string, content: string): Promise<{ text: string | null } | null> {
	try {
		const client = new Anthropic({ apiKey: key, timeout: 25_000, maxRetries: 1 });
		const response = await client.beta.messages.create({
			model: AI_MODEL,
			max_tokens: 2000,
			// If the model declines, the service retries on its standard fallback model.
			betas: ['server-side-fallback-2026-07-01'],
			fallbacks: 'default',
			output_config: { effort: 'low' },
			system,
			messages: [{ role: 'user', content }]
		});
		if (response.stop_reason !== 'end_turn') {
			console.error('coach: stopped early:', response.stop_reason);
			return { text: null };
		}
		const text = response.content.find((b) => b.type === 'text');
		return { text: text && 'text' in text ? text.text : null };
	} catch (error) {
		// No credit, network, service busy.
		if (error instanceof Anthropic.AuthenticationError) console.error('coach: the key was not accepted');
		else if (error instanceof Anthropic.RateLimitError) console.error('coach: rate limited');
		else if (error instanceof Anthropic.APIError) console.error(`coach: API error ${error.status}: ${error.message}`);
		else console.error('coach: failed', error);
		return null;
	}
}

/**
 * Chet answers a chat message. He always posts something once the checks
 * pass: the AI reply if it is fit to show, otherwise one of his written lines.
 */
async function chatReply(
	admin: SupabaseClient,
	o: { caller: string; name: string; messageId: string; facts: CoachFacts; today: string; now: Date }
): Promise<{ reply: string | null; why: string }> {
	if (!UUID.test(o.messageId)) return { reply: null, why: 'bad request' };
	const { data: m } = await admin.from('messages').select('id, group_id, user_id, body, created_at').eq('id', o.messageId).maybeSingle();
	if (!m || m.user_id !== o.caller || !mentionsChet(m.body)) return { reply: null, why: 'not for Chet' };
	if (o.now.getTime() - new Date(m.created_at).getTime() > 10 * 60 * 1000) return { reply: null, why: 'old' };

	// Everyone in the group must have AI Chet on: the reply is about all of them.
	const { data: members } = await admin.from('group_members').select('user_id').eq('group_id', m.group_id);
	const ids = (members ?? []).map((x) => x.user_id);
	if (!ids.includes(o.caller)) return { reply: null, why: 'not for Chet' };
	const { data: people } = await admin.from('profiles').select('id, display_name, ai_coach, roast_level, tough_week_until, time_zone, dog_name').in('id', ids);
	const group = people ?? [];
	if (group.length !== ids.length || group.some((p) => !p.ai_coach)) return { reply: null, why: 'group off' };

	// One answer per message, and a daily allowance per person.
	const slot = `chat:${m.id}`;
	const { data: todays } = await admin.from('coach_lines').select('slot').eq('user_id', o.caller).eq('date', o.today);
	const used = (todays ?? []).filter((r) => r.slot.startsWith('chat:'));
	if (used.some((r) => r.slot === slot)) return { reply: null, why: 'answered' };
	const n = Math.floor(Math.random() * 1000);
	const say = async (body: string, why: string) => {
		// The slot is taken first, so two phones can't make him answer twice.
		const { error: dup } = await admin.from('coach_lines').insert({ user_id: o.caller, date: o.today, slot, line: body });
		if (dup) return { reply: null, why: 'answered' };
		await admin.from('messages').insert({ id: crypto.randomUUID(), group_id: m.group_id, user_id: null, coach: true, body });
		return { reply: body, why };
	};
	if (used.length >= AI_CHAT_REPLIES_PER_DAY) {
		await chetSays(admin, m.group_id, `cap:${o.caller}:${o.today}`, CHAT_CAP, false);
		return { reply: null, why: 'cap' };
	}

	// A tough week or roast Off anywhere in the group, or a special day: a written, gentle line. No AI.
	if (group.some((p) => isGentle(p, o.now)) || occasionOn(o.today)) return say(pickFrom(CHAT_GENTLE, n), 'gentle');

	const key = Deno.env.get('ANTHROPIC_API_KEY');
	if (!key) return say(pickFrom(CHAT_FALLBACK, n), 'not set up');

	const nameOf = (id: string) => plainName(group.find((p) => p.id === id)?.display_name, 'A friend');
	const friendNames: Record<string, string> = {};
	for (const p of group) if (p.id !== o.caller) friendNames[p.id] = nameOf(p.id);
	const { data: seasons } = await admin.from('seasons').select('group_id, start_date, end_date').eq('group_id', m.group_id);
	const season = (seasons ?? []).find((s) => s.start_date <= o.today && o.today <= s.end_date);
	const { data: before } = await admin
		.from('messages')
		.select('user_id, coach, body, created_at')
		.eq('group_id', m.group_id)
		.lt('created_at', m.created_at)
		.not('body', 'is', null)
		.order('created_at', { ascending: false })
		.limit(6);
	const prompt = chatPrompt({
		facts: factsText({
			facts: o.facts,
			name: o.name,
			date: o.today,
			roast: group.every((p) => p.roast_level === 'spicy') ? 'spicy' : 'mild',
			questName: questForWeek(season, o.today)?.quest.name ?? null,
			friendNames
		}),
		asker: o.name,
		question: m.body ?? '',
		recent: (before ?? []).reverse().map((x) => ({ who: x.coach || !x.user_id ? 'Chet' : nameOf(x.user_id), text: x.body ?? '' })),
		dogs: group.map((p) => ({ owner: nameOf(p.id), names: dogNames(p.dog_name) }))
	});
	const answer = await askModel(key, CHET_CHAT_SYSTEM, prompt);
	const reply = answer ? checkLine(answer.text, CHAT_REPLY_MAX) : null;
	if (answer && !reply) console.error('coach: chat reply failed the checks:', answer.text ?? '(no text)');
	return say(reply ?? pickFrom(CHAT_FALLBACK, n), reply ? 'new' : 'fallback');
}

/**
 * Chet comments on the caller's own post, if it is a moment. A session gets
 * a comment for a big moment, or now and then for a light one. A fit check
 * gets outfit hype. One decision per post, remembered so it is never redone.
 */
async function commentOn(
	admin: SupabaseClient,
	o: {
		caller: string;
		me: { display_name: string | null; roast_level: string | null; tough_week_until: string | null; time_zone: string | null; ai_coach: boolean; dog_name: string | null };
		target: { kind: 'activity' | 'fit' | 'checkin'; id: string };
		facts: CoachFacts | null;
		today: string;
		now: Date;
		zone: string;
	}
): Promise<{ comment: string | null; why: string }> {
	const slot = `comment:${o.target.kind}:${o.target.id}`;
	const { data: todays } = await admin.from('coach_lines').select('slot, line').eq('user_id', o.caller).eq('date', o.today);
	const rows = todays ?? [];
	if (rows.some((r) => r.slot === slot)) return { comment: null, why: 'decided' };
	const n = Math.floor(Math.random() * 1000);
	const gentle = isGentle(o.me, o.now) || !!occasionOn(o.today);
	/** Remember the decision, then post the comment if there is one. */
	const decide = async (body: string | null, why: string) => {
		const { error: dup } = await admin.from('coach_lines').insert({ user_id: o.caller, date: o.today, slot, line: body });
		if (dup) return { comment: null, why: 'decided' };
		if (body) {
			const { error } = await admin.from('comments').insert({ target_kind: o.target.kind, target_id: o.target.id, owner_id: o.caller, user_id: null, coach: true, body });
			if (error) console.error('coach: could not comment:', error.message);
		}
		return { comment: body, why };
	};

	// A Martha day: a from-scratch recipe idea or a garden tip. Encouragement, so it comes in a gentle week too.
	if (o.target.kind === 'checkin') {
		const date = o.target.id;
		const { data: c } = await admin.from('check_ins').select('whole_foods').eq('user_id', o.caller).eq('date', date).maybeSingle();
		if (!c || (c.whole_foods !== 'yes' && c.whole_foods !== 'partly')) return { comment: null, why: 'not a Martha day' };
		const { error: dup } = await admin.from('notifications_sent').insert({ key: `comment:martha:${o.caller}:${date}` });
		if (dup) return { comment: null, why: 'decided' };
		const body = marthaComment({ date, wholeFoods: c.whole_foods, n });
		const { error } = await admin.from('comments').insert({ target_kind: 'checkin', target_id: `${o.caller}:${date}`, owner_id: o.caller, user_id: null, coach: true, body });
		if (error) console.error('coach: could not comment:', error.message);
		return { comment: body, why: 'martha' };
	}

	if (o.target.kind === 'fit') {
		const { data: fit } = await admin.from('fit_checks').select('id, user_id, created_at').eq('id', o.target.id).maybeSingle();
		if (!fit || fit.user_id !== o.caller) return { comment: null, why: 'not found' };
		if (o.now.getTime() - new Date(fit.created_at).getTime() > 60 * 60 * 1000) return { comment: null, why: 'old' };
		// No comments on how anyone looks in a tough week or with roast Off.
		return gentle ? decide(null, 'gentle') : decide(pickFrom(FIT_CHECK_COMMENTS, n), 'fit');
	}

	const facts = o.facts!;
	const { data: a } = await admin.from('activities').select('id, user_id, date, type, minutes, source, created_at').eq('id', o.target.id).maybeSingle();
	if (!a || a.user_id !== o.caller) return { comment: null, why: 'not found' };
	if (o.now.getTime() - new Date(a.created_at).getTime() > 12 * 60 * 60 * 1000) return { comment: null, why: 'old' };
	// Every session of 30 minutes or more gets a comment. Shorter ones share a small daily allowance.
	const long = a.minutes >= LONG_COMMENT_MINUTES;
	if (!long && rows.filter((r) => r.slot.startsWith('comment:activity:') && r.line).length >= COMMENTS_PER_DAY) return decide(null, 'cap');

	const { data: rest } = await admin.from('activities').select('date, minutes').eq('user_id', o.caller).neq('id', a.id).limit(3000);
	// The hour only means something when it was logged by hand on the day itself.
	const loggedOnDay = a.source === 'manual' && localDay(new Date(a.created_at), o.zone) === a.date;
	const hour = loggedOnDay ? Number(new Intl.DateTimeFormat('en-GB', { timeZone: o.zone, hour: '2-digit', hourCycle: 'h23' }).format(new Date(a.created_at))) : null;
	const dog = dogNames(o.me.dog_name);
	const found = momentsFor({ session: a, others: rest ?? [], hour, streak: facts.streak, percent: facts.percent, questDone: facts.questDone, hasDog: dog.length > 0 });

	// A big moment is marked once: one comment per milestone, per comeback day, per week's targets.
	const week = mondayOf(a.date);
	const onceKey: Partial<Record<Moment, string>> = {
		milestone: `${facts.streak}`,
		comeback: a.date,
		longest: `${a.minutes}`,
		quest: week,
		targets: week
	};
	let moment: Moment | null = null;
	for (const m of found.big) {
		const { error: dup } = await admin.from('notifications_sent').insert({ key: `comment:${m}:${o.caller}:${onceKey[m]}` });
		if (!dup) {
			moment = m;
			break;
		}
	}
	if (!moment && !gentle && found.light && Math.random() < LIGHT_MOMENT_CHANCE) moment = found.light;
	if (!moment && long) moment = 'solid';
	if (!moment) return decide(null, 'not a moment');
	if (gentle) return BIG_MOMENTS.includes(moment) || moment === 'solid' ? decide(pickFrom(SESSION_COMMENTS_GENTLE, n), 'gentle') : decide(null, 'gentle');

	const written = pickFrom(SESSION_COMMENTS[moment], n)({ minutes: a.minutes, days: facts.streak, dog: dog[0] ?? 'The dog' });
	const key = Deno.env.get('ANTHROPIC_API_KEY');
	if (!o.me.ai_coach || !key) return decide(written, moment);

	// The comment is about this person only, so no friends are named to the model.
	const name = plainName(o.me.display_name, 'them');
	const prompt = commentPrompt({
		facts: factsText({ facts: { ...facts, friends: [] }, name, date: o.today, roast: o.me.roast_level === 'spicy' ? 'spicy' : 'mild', questName: null, friendNames: {} }),
		name,
		session: { minutes: a.minutes, type: a.type },
		moment,
		dog
	});
	const answer = await askModel(key, CHET_COMMENT_SYSTEM, prompt);
	const line = answer ? checkLine(answer.text, COMMENT_MAX) : null;
	if (answer && !line) console.error('coach: comment failed the checks:', answer.text ?? '(no text)');
	return decide(line ?? written, line ? `${moment} (ai)` : moment);
}

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
	if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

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
	const facts = cleanFacts(input.facts);
	// A comment on a fit check needs no numbers. Everything else does.
	const c = (input.comment ?? null) as { kind?: unknown; id?: unknown } | null;
	const DATE = /^\d{4}-\d{2}-\d{2}$/;
	const comment =
		c && (c.kind === 'activity' || c.kind === 'fit') && typeof c.id === 'string' && UUID.test(c.id)
			? { kind: c.kind, id: c.id }
			: c && c.kind === 'checkin' && typeof c.id === 'string' && DATE.test(c.id)
				? { kind: 'checkin' as const, id: c.id }
				: null;
	if (!facts && comment?.kind !== 'fit' && comment?.kind !== 'checkin') return json({ error: 'Bad request' }, 400);
	const sample = input.sample === true;

	const { data: me } = await admin
		.from('profiles')
		.select('display_name, time_zone, roast_level, tough_week_until, ai_coach, dog_name')
		.eq('id', caller)
		.single();
	if (!me) return json({ line: null, why: 'off' });

	const now = new Date();
	const zone = me.time_zone || 'Australia/Melbourne';
	const today = localDay(now, zone);
	// A post that might deserve a comment from Chet. Works with AI Chet off too: then the lines are written ones.
	if (comment) return json(await commentOn(admin, { caller, me, target: comment, facts, today, now, zone }));
	if (!me.ai_coach || !facts) return json({ line: null, why: 'off' });
	// Someone spoke to Chet in the group chat: he answers there.
	if (typeof input.chat === 'string') return json(await chatReply(admin, { caller, name: plainName(me.display_name, 'Someone'), messageId: input.chat, facts, today, now }));

	// Gentle days keep the written lines: no AI in a tough week or with roasts off.
	if (isGentle(me, now) || occasionOn(today)) return json({ line: null, why: 'gentle' });

	// Already written today? Reuse it. Otherwise check the day's allowance.
	const { data: todays } = await admin.from('coach_lines').select('slot, line').eq('user_id', caller).eq('date', today);
	const rows = todays ?? [];
	// Try-out lines and chat replies have their own allowances.
	const isSample = (slot: string) => slot.startsWith('sample:') || slot.startsWith('chat:') || slot.startsWith('comment:');
	let slot: string = facts.status;
	if (sample) {
		const used = rows.filter((r) => r.slot.startsWith('sample:')).length;
		if (used >= AI_SAMPLES_PER_DAY) return json({ line: null, why: 'cap' });
		slot = `sample:${used + 1}`;
	} else {
		const existing = rows.find((r) => r.slot === slot);
		if (existing) return json({ line: existing.line, why: existing.line ? 'saved' : 'failed' });
		if (rows.filter((r) => !isSample(r.slot)).length >= AI_LINES_PER_DAY) return json({ line: null, why: 'cap' });
	}

	const key = Deno.env.get('ANTHROPIC_API_KEY');
	if (!key) return json({ line: null, why: 'not set up' }, 503);

	// Friends: same group only, and only those who have AI Chet on themselves.
	const { data: mine } = await admin.from('group_members').select('group_id').eq('user_id', caller);
	const groups = (mine ?? []).map((g) => g.group_id);
	const friendNames: Record<string, string> = {};
	let questName: string | null = null;
	if (groups.length) {
		const { data: members } = await admin.from('group_members').select('user_id').in('group_id', groups).neq('user_id', caller);
		const ids = [...new Set((members ?? []).map((m) => m.user_id))];
		if (ids.length) {
			const { data: friends } = await admin.from('profiles').select('id, display_name, ai_coach').in('id', ids);
			for (const f of friends ?? []) if (f.ai_coach) friendNames[f.id] = plainName(f.display_name, 'A friend');
		}
		const { data: seasons } = await admin.from('seasons').select('group_id, start_date, end_date').in('group_id', groups);
		const season = (seasons ?? []).find((s) => s.start_date <= today && today <= s.end_date);
		questName = questForWeek(season, today)?.quest.name ?? null;
	}

	// The dog comes up on walks, and now and then otherwise. Not every line.
	const dog = dogNames(me.dog_name);
	const dogNow = dog.length > 0 && (facts.todayTypes.includes('walk') ? Math.random() < 0.7 : Math.random() < 0.25);

	const prompt = factsText({
		facts,
		name: plainName(me.display_name, 'the person'),
		date: today,
		roast: me.roast_level === 'spicy' ? 'spicy' : 'mild',
		questName,
		friendNames,
		angle: ANGLES[Math.floor(Math.random() * ANGLES.length)],
		dog: dogNow ? dog : undefined
	});

	const answer = await askModel(key, CHET_SYSTEM, `${prompt}\n\nWrite Chet's line for ${plainName(me.display_name, 'them')} now.`);
	// A fault on the way. Nothing is saved, so it can be tried again later.
	if (!answer) return json({ line: null, why: 'error' });
	const line = checkLine(answer.text);
	// Logged so the instructions can be tuned. It was never shown to anyone.
	if (!line) console.error('coach: line failed the checks:', answer.text ?? '(no text)');

	// Save it, good or not, so this slot is never paid for twice.
	await admin.from('coach_lines').insert({ user_id: caller, date: today, slot, line });
	return json({ line, why: line ? 'new' : 'failed' });
});

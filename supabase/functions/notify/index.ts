// Sends push notifications. Runs on Supabase (an "edge function").
//
// The app calls this right after a session, reaction or comment is saved:
//   { kind: 'activity', id }           -> tells the rest of the group
//   { kind: 'reaction', target_kind, target_id, reaction } -> tells the post's owner
//   { kind: 'comment', id }            -> tells the post's owner
//   { kind: 'test' }                   -> sends a test to the caller's own phones
//
// It never trusts the caller. It looks the row up itself, checks the caller
// made it, works out who is allowed to hear about it (same group only),
// skips anyone muted or in quiet hours, and never sends the same thing twice.
//
// Secrets (set in Supabase, never in the repo): VAPID_PRIVATE_KEY.
// Also needs VAPID_PUBLIC_KEY and VAPID_SUBJECT (a mailto: or https: contact).

import { createClient } from 'jsr:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { commented, friendLogged, reacted, shouldNotify, type Push } from '../_shared/rules.ts';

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

	// Pasted keys often pick up spaces, line breaks or trailing "=". Tidy them.
	const tidy = (name: string) => (Deno.env.get(name) ?? '').replace(/\s+/g, '').replace(/=+$/, '');
	const publicKey = tidy('VAPID_PUBLIC_KEY');
	const privateKey = tidy('VAPID_PRIVATE_KEY');
	const subject = tidy('VAPID_SUBJECT');
	if (!publicKey || !privateKey || !subject) return json({ error: 'Push keys are not set up' }, 503);
	try {
		webpush.setVapidDetails(subject, publicKey, privateKey);
	} catch (err) {
		// Says which setting is the wrong shape, never its value.
		return json({ error: 'Push keys are not valid', detail: String((err as Error).message), publicKeyLength: publicKey.length, privateKeyLength: privateKey.length }, 503);
	}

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
		const sent = await deliver(caller, {
			title: 'Ripped by 50',
			body: 'Test notification. It works. The couch has been informed.',
			url: '/',
			tag: 'test'
		});
		return json({ sent });
	}

	const { data: me } = await admin.from('profiles').select('display_name').eq('id', caller).single();
	const name = me?.display_name || 'Someone';
	const n = Math.floor(Math.random() * 1000);

	// Work out what happened, who should hear, and a key so it's sent once.
	let key: string;
	let recipients: string[];
	let build: (gentle: boolean) => Push;

	if (input.kind === 'activity' && typeof input.id === 'string' && UUID.test(input.id)) {
		const { data: a } = await admin.from('activities').select('id, user_id, type, minutes, created_at').eq('id', input.id).maybeSingle();
		if (!a || a.user_id !== caller) return json({ error: 'Not found' }, 404);
		// Old sessions synced late aren't news.
		if (Date.now() - new Date(a.created_at).getTime() > 12 * 60 * 60 * 1000) return json({ sent: 0, skipped: 'old' });
		key = `activity:${a.id}`;
		recipients = await groupmates(caller);
		build = (gentle) => friendLogged({ name, minutes: a.minutes, type: a.type, gentle, activityId: a.id }, n);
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
		recipients = r.owner_id === caller ? [] : (await groupmates(caller)).filter((id) => id === r.owner_id);
		build = () => reacted({ name, kind: r.kind, targetKind: r.target_kind, targetId: r.target_id }, n);
	} else if (input.kind === 'comment' && typeof input.id === 'string' && UUID.test(input.id)) {
		const { data: c } = await admin.from('comments').select('id, user_id, owner_id, body').eq('id', input.id).maybeSingle();
		if (!c || c.user_id !== caller) return json({ error: 'Not found' }, 404);
		key = `comment:${c.id}`;
		recipients = c.owner_id === caller ? [] : (await groupmates(caller)).filter((id) => id === c.owner_id);
		build = () => commented({ name, body: c.body, commentId: c.id }, n);
	} else {
		return json({ error: 'Bad request' }, 400);
	}

	if (!recipients.length) return json({ sent: 0 });

	// Only once. If this key is already in the list, stop.
	const { error: dup } = await admin.from('notifications_sent').insert({ key });
	if (dup) return json({ sent: 0, skipped: 'already sent' });

	const { data: people } = await admin
		.from('profiles')
		.select('id, muted, time_zone, quiet_start, quiet_end, roast_level')
		.in('id', recipients);
	const now = new Date();
	let sent = 0;

	for (const person of people ?? []) {
		if (!shouldNotify(person, now)) continue;
		sent += await deliver(person.id, build(person.roast_level === 'off'));
	}
	return json({ sent });

	/** Send one notification to every phone a person has registered. Returns how many went. */
	async function deliver(userId: string, push: Push): Promise<number> {
		let count = 0;
		const { data: subs } = await admin.from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', userId);
		for (const sub of subs ?? []) {
			try {
				await webpush.sendNotification(
					{ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
					JSON.stringify(push),
					{ TTL: 60 * 60 * 4 }
				);
				count++;
			} catch (err) {
				// 404 or 410: that phone has turned notifications off. Forget it.
				const status = (err as { statusCode?: number }).statusCode;
				if (status === 404 || status === 410) await admin.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
				else console.error('push failed', status, (err as Error).message);
			}
		}
		return count;
	}

	/** Everyone who shares a group with this person (not including them). */
	async function groupmates(userId: string): Promise<string[]> {
		const { data: mine } = await admin.from('group_members').select('group_id').eq('user_id', userId);
		const groups = (mine ?? []).map((g) => g.group_id);
		if (!groups.length) return [];
		const { data: others } = await admin.from('group_members').select('user_id').in('group_id', groups).neq('user_id', userId);
		return [...new Set((others ?? []).map((o) => o.user_id))];
	}
});

// Evening reminders from Coach Chet. Runs on Supabase (an "edge function").
//
// The database calls this every 15 minutes (see the reminders migration).
// For each person it checks, in their own time zone: is a reminder due now,
// have they done ten minutes today, are they resting, are they muted or in
// quiet hours. Each reminder is sent at most once.
//
// Only the database's scheduled job may call this. It proves itself with a
// key that lives in the database (public.cron_keys) and nowhere else, so
// Supabase's sign-in check is off for this function (see config.jsonc).

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { dueNudge, localDay, needsNudge, nudge, shouldNotify, type Roast } from '../_shared/rules.ts';
import { deliver, setUpPush } from '../_shared/send.ts';

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
	if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
	let input: Record<string, unknown> = {};
	try {
		input = await req.json();
	} catch {
		return json({ error: 'Bad request' }, 400);
	}

	const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
		auth: { persistSession: false }
	});

	const { data: key } = await admin.from('cron_keys').select('secret').eq('name', 'remind').maybeSingle();
	if (!key?.secret || typeof input.key !== 'string' || input.key !== key.secret) return json({ error: 'Not allowed' }, 401);

	const keys = setUpPush();
	if (!keys.ok) return json(keys, 503);

	const { data: people, error } = await admin
		.from('profiles')
		.select('id, time_zone, muted, quiet_start, quiet_end, roast_level, nudges_on, nudge_first, nudge_second')
		.eq('nudges_on', true)
		.eq('muted', false);
	if (error) return json({ error: 'Could not read profiles' }, 500);

	const now = new Date();
	let sent = 0;
	let due = 0;

	for (const p of people ?? []) {
		const which = dueNudge(now, p.time_zone, p.nudge_first, p.nudge_second);
		if (!which || !shouldNotify(p, now)) continue;
		const today = localDay(now, p.time_zone);

		const [{ data: acts }, { data: rest }] = await Promise.all([
			admin.from('activities').select('minutes').eq('user_id', p.id).eq('date', today),
			admin.from('rest_days').select('date').eq('user_id', p.id).eq('date', today)
		]);
		const minutes = (acts ?? []).reduce((n, a) => n + a.minutes, 0);
		if (!needsNudge(minutes, (rest ?? []).length > 0)) continue;
		due++;

		// Once only.
		const { error: dup } = await admin.from('notifications_sent').insert({ key: `nudge:${p.id}:${today}:${which}` });
		if (dup) continue;
		sent += await deliver(admin, p.id, nudge({ which, roast: p.roast_level as Roast, date: today }, Math.floor(Math.random() * 1000)));
	}
	return json({ checked: people?.length ?? 0, due, sent });
});

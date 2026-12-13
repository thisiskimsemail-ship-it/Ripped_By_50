// Receives workouts from Apple Health. Runs on Supabase (an "edge function").
//
// An Apple Shortcut on the person's iPhone posts here, either one workout:
//   { key, type, start, duration, distance }
// or several:
//   { key, workouts: [{ type, start, duration, distance }, ...] }
//
// There is no sign-in here: a Shortcut can't sign in. Instead each person has
// a long private key (made on the Apple Health screen in the app). This
// function checks the key itself against the scrambled copy in the database.
// Because of that, Supabase's own sign-in check is switched off for this one
// function (see supabase/config.jsonc).
//
// Only workouts are accepted. Anything else in the request is ignored.
// The rules (types, dates, no double counting) are in ../_shared/health.ts.

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { cheerIfEveryoneMoved } from '../_shared/chet-chat.ts';
import { decide } from '../_shared/health.ts';
import { friendLogged } from '../_shared/rules.ts';
import { groupmates, setUpPush, tell } from '../_shared/send.ts';

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

async function sha256(text: string): Promise<string> {
	const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
	return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
	if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

	let input: Record<string, unknown>;
	try {
		const text = await req.text();
		if (text.length > 100_000) return json({ error: 'Too big' }, 413);
		input = JSON.parse(text);
	} catch {
		return json({ error: "Couldn't read that. Send JSON." }, 400);
	}
	if (!input || typeof input !== 'object') return json({ error: "Couldn't read that. Send JSON." }, 400);

	// The key comes in the body (or a header), never in the address, so it
	// doesn't end up in logs.
	const key = String(input.key ?? req.headers.get('x-health-key') ?? '').trim();
	if (!/^[0-9a-f]{64}$/.test(key)) return json({ error: 'Key missing or wrong. Check the key in your Shortcut.' }, 401);

	const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
		auth: { persistSession: false }
	});

	const { data: link } = await admin.from('health_links').select('user_id').eq('token_hash', await sha256(key)).maybeSingle();
	if (!link) return json({ error: 'Key missing or wrong. Check the key in your Shortcut.' }, 401);
	const userId: string = link.user_id;
	await admin.from('health_links').update({ last_used_at: new Date().toISOString() }).eq('user_id', userId);

	const raw = (Array.isArray(input.workouts) ? input.workouts : [input]).filter(
		(w): w is Record<string, unknown> => !!w && typeof w === 'object'
	);
	if (raw.length > 50) return json({ error: 'Too many workouts in one go (50 at most).' }, 413);

	const { data: profile } = await admin.from('profiles').select('display_name, time_zone').eq('id', userId).single();
	const timeZone = profile?.time_zone || 'Australia/Melbourne';
	const now = new Date();

	// What's already there for the last few days (hand logs and earlier imports).
	const since = new Date(now.getTime() - 4 * 86_400_000).toISOString().slice(0, 10);
	const { data: existing, error: readError } = await admin
		.from('activities')
		.select('date, type, minutes, source, health_id')
		.eq('user_id', userId)
		.gte('date', since);
	if (readError) return json({ error: 'Something went wrong on our side. Try again later.' }, 500);

	const decisions = decide(raw, existing ?? [], now, timeZone);
	const results: { saved: boolean; reason?: string; type?: string; minutes?: number; date?: string }[] = [];
	const saved: { id: string; minutes: number; type: string; date: string }[] = [];

	for (const d of decisions) {
		if (d.action === 'skip') {
			results.push({ saved: false, reason: d.reason });
			continue;
		}
		const id = crypto.randomUUID();
		const { error } = await admin.from('activities').insert({ id, user_id: userId, source: 'health', ...d.workout });
		if (error) {
			// 23505: the same workout landed a moment ago from another run.
			results.push({ saved: false, reason: error.code === '23505' ? 'already imported' : "couldn't save" });
			if (error.code !== '23505') console.error('health insert failed', error.code, error.message);
			continue;
		}
		const { type, minutes, date } = d.workout;
		saved.push({ id, minutes, type, date });
		results.push({ saved: true, type, minutes, date });
	}

	// Tell the group, at most once per person per day, about the longest new
	// workout from today. Earlier days aren't news.
	const today = new Intl.DateTimeFormat('en-CA', { timeZone }).format(now);
	const news = saved.filter((s) => s.date === today).sort((a, b) => b.minutes - a.minutes)[0];
	let notified = 0;
	if (news && setUpPush().ok) {
		const name = profile?.display_name || 'Someone';
		const n = Math.floor(Math.random() * 1000);
		const out = await tell(admin, `health:${userId}:${today}`, await groupmates(admin, userId), (gentle) =>
			friendLogged({ name, minutes: news.minutes, type: news.type, gentle, activityId: news.id }, n),
			'activity'
		);
		notified = out.sent;
	}

	if (saved.some((s) => s.date === today)) await cheerIfEveryoneMoved(admin, userId, today);

	return json({ saved: saved.length, skipped: results.length - saved.length, notified, workouts: results });
});

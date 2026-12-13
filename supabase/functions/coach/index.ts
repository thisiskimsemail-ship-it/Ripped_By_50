// AI Coach Chet. Writes Chet's line of the day for the person who is asking.
// Runs on Supabase (an "edge function"). The app calls it when Home opens:
//   { facts: {...} }                -> today's line for the caller
//   { facts: {...}, sample: true }  -> a try-out line (small separate allowance)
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
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { ANGLES, AI_LINES_PER_DAY, AI_MODEL, AI_SAMPLES_PER_DAY, CHET_SYSTEM, checkLine, cleanFacts, dogNames, factsText, plainName } from '../_shared/coach-ai.ts';
import { questForWeek } from '../_shared/quests.ts';
import { isGentle, localDay, occasionOn } from '../_shared/rules.ts';

const cors = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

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
	if (!facts) return json({ error: 'Bad request' }, 400);
	const sample = input.sample === true;

	const { data: me } = await admin
		.from('profiles')
		.select('display_name, time_zone, roast_level, tough_week_until, ai_coach, dog_name')
		.eq('id', caller)
		.single();
	if (!me?.ai_coach) return json({ line: null, why: 'off' });

	const now = new Date();
	const zone = me.time_zone || 'Australia/Melbourne';
	const today = localDay(now, zone);
	// Gentle days keep the written lines: no AI in a tough week or with roasts off.
	if (isGentle(me, now) || occasionOn(today)) return json({ line: null, why: 'gentle' });

	// Already written today? Reuse it. Otherwise check the day's allowance.
	const { data: todays } = await admin.from('coach_lines').select('slot, line').eq('user_id', caller).eq('date', today);
	const rows = todays ?? [];
	const isSample = (slot: string) => slot.startsWith('sample:');
	let slot: string = facts.status;
	if (sample) {
		const used = rows.filter((r) => isSample(r.slot)).length;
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

	let line: string | null = null;
	try {
		const client = new Anthropic({ apiKey: key, timeout: 25_000, maxRetries: 1 });
		const response = await client.beta.messages.create({
			model: AI_MODEL,
			max_tokens: 2000,
			// If the model declines, the service retries on its standard fallback model.
			betas: ['server-side-fallback-2026-07-01'],
			fallbacks: 'default',
			output_config: { effort: 'low' },
			system: CHET_SYSTEM,
			messages: [{ role: 'user', content: `${prompt}\n\nWrite Chet's line for ${plainName(me.display_name, 'them')} now.` }]
		});
		if (response.stop_reason === 'end_turn') {
			const text = response.content.find((b) => b.type === 'text');
			line = checkLine(text && 'text' in text ? text.text : null);
			// Logged so the instructions can be tuned. It was never shown to anyone.
			if (!line) console.error('coach: line failed the checks:', text && 'text' in text ? text.text : '(no text)');
		} else {
			console.error('coach: stopped early:', response.stop_reason);
		}
	} catch (error) {
		// A fault on the way (no credit, network, service busy). Nothing is saved, so it can be tried again later.
		if (error instanceof Anthropic.AuthenticationError) console.error('coach: the key was not accepted');
		else if (error instanceof Anthropic.RateLimitError) console.error('coach: rate limited');
		else if (error instanceof Anthropic.APIError) console.error(`coach: API error ${error.status}: ${error.message}`);
		else console.error('coach: failed', error);
		return json({ line: null, why: 'error' });
	}

	// Save it, good or not, so this slot is never paid for twice.
	await admin.from('coach_lines').insert({ user_id: caller, date: today, slot, line });
	return json({ line, why: line ? 'new' : 'failed' });
});

// Evening reminders from Coach Chet. Runs on Supabase (an "edge function").
//
// The database calls this every 15 minutes (see the reminders migration).
// For each person it checks, in their own time zone: is a reminder due now,
// have they done ten minutes today, are they resting, are they muted or in
// quiet hours. Each reminder is sent at most once.
// It also deletes videos older than 60 days.
//
// On Christmas Day and New Year's Day the evening reminders are the gentle ones.
// On Monday at 9am it announces the week's side quest, and on Sunday at 7pm
// it says the week's recap is ready, and sends Chet's weekly email.
// It also sends the "gone quiet for two days" messages at 9am: one to the
// person, and one to each friend in their group.
//
// Only the database's scheduled job may call this. It proves itself with a
// key that lives in the database (public.cron_keys) and nowhere else, so
// Supabase's sign-in check is off for this function (see config.jsonc).

import { createClient } from 'jsr:@supabase/supabase-js@2';
import {
	dueNudge,
	goneQuiet,
	isGentle,
	occasionOn,
	localDay,
	needsNudge,
	nudge,
	QUIET_CHECK_TIME,
	quietFriend,
	quietSelf,
	shiftDay,
	shouldNotify,
	type Roast
} from '../_shared/rules.ts';
import { energyAsk, GOALS_TIME, goalsReview, MARTHA_TIME, marthaAsk, mondayOf, questForWeek, questStart, RECAP_TIME, recapReady, seasonStart } from '../_shared/quests.ts';
import { chetSays } from '../_shared/chet-chat.ts';
import { deliver, setUpPush } from '../_shared/send.ts';
import { sendSundayEmails } from '../_shared/weekly-email-send.ts';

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
		.select('id, display_name, time_zone, muted, quiet_start, quiet_end, roast_level, tough_week_until, nudges_on, nudge_first, nudge_second')
		.eq('muted', false);
	if (error) return json({ error: 'Could not read profiles' }, 500);

	const now = new Date();
	let sent = 0;
	let due = 0;

	for (const p of people ?? []) {
		if (!p.nudges_on) continue;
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
		sent += await deliver(admin, p.id, nudge({ which, roast: (occasionOn(today) ? 'off' : p.roast_level) as Roast, date: today, toughWeek: isGentle({ ...p, roast_level: null }, now) }, Math.floor(Math.random() * 1000)), { keep: false });
	}

	// ---- The morning a season starts: Chet opens it --------------------------------
	// From 8am on the first day (each person's own clock), an hour before the
	// side quest. In the chat once per group, and a notification each. The chat
	// post puts it under everyone's bell. Sent once; a later run the same day
	// catches anyone who was in quiet hours at 8.
	const SEASON_OPEN_TIME = '08:00';
	const opening = (people ?? []).filter((p) => dueNudge(now, p.time_zone, SEASON_OPEN_TIME, SEASON_OPEN_TIME, 16 * 60) !== null && shouldNotify(p, now));
	if (opening.length) {
		const { data: members } = await admin.from('group_members').select('group_id, user_id');
		const { data: seasons } = await admin.from('seasons').select('group_id, name, team_goal_days, start_date, end_date');
		for (const p of opening) {
			const today = localDay(now, p.time_zone || 'Australia/Melbourne');
			const groups = (members ?? []).filter((m) => m.user_id === p.id).map((m) => m.group_id);
			const season = (seasons ?? []).find((s) => groups.includes(s.group_id) && s.start_date === today);
			if (!season) continue;
			const solo = !(members ?? []).some((m) => m.group_id === season.group_id && m.user_id !== p.id);
			const push = seasonStart({ name: season.name, days: season.team_goal_days, solo, startDate: season.start_date }, season.team_goal_days);
			await chetSays(admin, season.group_id, `season-start:${season.group_id}:${season.start_date}`, push.body, { url: push.url });
			const { error: dup } = await admin.from('notifications_sent').insert({ key: `season-start:${p.id}:${season.start_date}` });
			if (!dup) sent += await deliver(admin, p.id, push, { keep: false });
		}
	}

	// ---- Gone quiet for two days ---------------------------------------------
	// At 9am (each person's own clock): a gentle word to anyone whose last two
	// days were both missed, and a heads-up to their friends. Once per stretch.
	const nineAm = (zone: string) => dueNudge(now, zone, QUIET_CHECK_TIME, QUIET_CHECK_TIME) !== null;
	const awake = (people ?? []).filter((p) => nineAm(p.time_zone) && shouldNotify(p, now));
	let quiet = 0;
	let quests = 0;
	if (awake.length) {
		const { data: members } = await admin.from('group_members').select('group_id, user_id');
		const { data: seasons } = await admin.from('seasons').select('group_id, name, team_goal_days, start_date, end_date');
		const { data: everyone } = await admin.from('profiles').select('id, display_name, time_zone, tough_week_until');

		// Monday morning: Chet sets this week's side quest.
		for (const p of awake) {
			const today = localDay(now, p.time_zone || 'Australia/Melbourne');
			if (mondayOf(today) !== today) continue;
			const groups = (members ?? []).filter((m) => m.user_id === p.id).map((m) => m.group_id);
			const season = (seasons ?? []).find((s) => groups.includes(s.group_id) && s.start_date <= today && today <= s.end_date);
			const q = questForWeek(season, today);
			if (!q) continue;
			const solo = !(members ?? []).some((m) => groups.includes(m.group_id) && m.user_id !== p.id);
			// Chet sets it in the group chat too, once per group.
			if (season) await chetSays(admin, season.group_id, `quest-start:${season.group_id}:${q.weekStart}`, questStart(q.quest, { solo, weekStart: q.weekStart }).body, { url: '/quests' });
			const { error: dup } = await admin.from('notifications_sent').insert({ key: `quest-start:${p.id}:${q.weekStart}` });
			if (!dup) {
				quests++;
				sent += await deliver(admin, p.id, questStart(q.quest, { solo, weekStart: q.weekStart }), { keep: false });
			}
		}

		for (const person of everyone ?? []) {
			const zone = person.time_zone || 'Australia/Melbourne';
			const today = localDay(now, zone);
			const groups = (members ?? []).filter((m) => m.user_id === person.id).map((m) => m.group_id);
			// The season they are in right now.
			const season = (seasons ?? []).find((s) => groups.includes(s.group_id) && s.start_date <= today && today <= s.end_date);
			if (!season) continue;
			const friends = new Set((members ?? []).filter((m) => groups.includes(m.group_id) && m.user_id !== person.id).map((m) => m.user_id));
			const toSelf = awake.find((p) => p.id === person.id && p.nudges_on);
			// In someone's tough week, nobody else is told they've gone quiet.
			const toFriends = isGentle({ ...person, roast_level: null }, now) ? [] : awake.filter((p) => friends.has(p.id));
			if (!toSelf && !toFriends.length) continue;

			const since = shiftDay(today, -3);
			const [{ data: acts }, { data: rest }] = await Promise.all([
				admin.from('activities').select('date, minutes').eq('user_id', person.id).gte('date', since),
				admin.from('rest_days').select('date').eq('user_id', person.id).gte('date', since)
			]);
			const minutes = new Map<string, number>();
			for (const a of acts ?? []) minutes.set(a.date, (minutes.get(a.date) ?? 0) + a.minutes);
			const covered = new Set<string>((rest ?? []).map((r) => r.date));
			for (const [date, m] of minutes) if (m >= 10) covered.add(date);
			if (!goneQuiet({ covered, today, startDate: season.start_date, endDate: season.end_date })) continue;
			quiet++;

			const n = Math.floor(Math.random() * 1000);
			if (toSelf) {
				const { error: dup } = await admin.from('notifications_sent').insert({ key: `quiet:${person.id}:${today}` });
				if (!dup) sent += await deliver(admin, person.id, quietSelf({ gentle: isGentle(toSelf, now), date: today }, n));
			}
			for (const f of toFriends) {
				const { error: dup } = await admin.from('notifications_sent').insert({ key: `quiet:${person.id}:${today}:${f.id}` });
				if (!dup) sent += await deliver(admin, f.id, quietFriend({ name: person.display_name || 'Your friend', date: today }, n));
			}
		}
	}

	// ---- Sunday evening: the week's recap is ready -------------------------------
	let recaps = 0;
	const sundayEvening = (people ?? []).filter((p) => {
		const today = localDay(now, p.time_zone || 'Australia/Melbourne');
		return shiftDay(mondayOf(today), 6) === today && dueNudge(now, p.time_zone, RECAP_TIME, RECAP_TIME) !== null && shouldNotify(p, now);
	});
	if (sundayEvening.length) {
		const { data: members } = await admin.from('group_members').select('group_id, user_id');
		const { data: seasons } = await admin.from('seasons').select('group_id, start_date, end_date');
		for (const p of sundayEvening) {
			const today = localDay(now, p.time_zone || 'Australia/Melbourne');
			const groups = (members ?? []).filter((m) => m.user_id === p.id).map((m) => m.group_id);
			const season = (seasons ?? []).find((s) => groups.includes(s.group_id) && s.start_date <= today && today <= s.end_date);
			const q = questForWeek(season, today);
			if (!q) continue;
			if (season) await chetSays(admin, season.group_id, `recap:${season.group_id}:${q.weekStart}`, recapReady({ week: q.week, weekStart: q.weekStart }, q.week).body, { url: '/recap' });
			const { error: dup } = await admin.from('notifications_sent').insert({ key: `recap:${p.id}:${q.weekStart}` });
			if (!dup) {
				recaps++;
				sent += await deliver(admin, p.id, recapReady({ week: q.week, weekStart: q.weekStart }, q.week), { keep: false });
			}
		}
	}
	// ---- Sunday afternoon: look over next week's goals ---------------------------
	// To each person, not the chat. Kept under their bell. Only while a season is on.
	let goals = 0;
	const sundayAfternoon = (people ?? []).filter((p) => {
		const today = localDay(now, p.time_zone || 'Australia/Melbourne');
		return shiftDay(mondayOf(today), 6) === today && dueNudge(now, p.time_zone, GOALS_TIME, GOALS_TIME) !== null && shouldNotify(p, now);
	});
	if (sundayAfternoon.length) {
		const { data: members } = await admin.from('group_members').select('group_id, user_id');
		const { data: seasons } = await admin.from('seasons').select('group_id, start_date, end_date');
		for (const p of sundayAfternoon) {
			const today = localDay(now, p.time_zone || 'Australia/Melbourne');
			const tomorrow = shiftDay(today, 1);
			const groups = (members ?? []).filter((m) => m.user_id === p.id).map((m) => m.group_id);
			// Only if there is a next week to plan for.
			if (!(seasons ?? []).some((s) => groups.includes(s.group_id) && s.start_date <= tomorrow && tomorrow <= s.end_date)) continue;
			const { error: dup } = await admin.from('notifications_sent').insert({ key: `goals:${p.id}:${tomorrow}` });
			if (!dup) {
				goals++;
				sent += await deliver(admin, p.id, goalsReview({ weekStart: tomorrow }, Math.floor(Math.random() * 1000)));
			}
		}
	}

	// ---- First thing: how's the energy? ------------------------------------------
	// When each person's quiet hours end (7am by default), if they haven't given
	// today's energy yet. Taps open Home, where Chet's plan for the day follows.
	// Within three hours, so a muted or quiet stretch doesn't lose it entirely.
	let mornings = 0;
	const waking = (people ?? []).filter(
		(p) => p.nudges_on && dueNudge(now, p.time_zone, p.quiet_end, p.quiet_end, 180) !== null && shouldNotify(p, now)
	);
	// ---- Evening: was today a Martha day? ----------------------------------------
	let marthas = 0;
	const evening = (people ?? []).filter((p) => p.nudges_on && dueNudge(now, p.time_zone, MARTHA_TIME, MARTHA_TIME, 120) !== null && shouldNotify(p, now));
	if (waking.length || evening.length) {
		const { data: members } = await admin.from('group_members').select('group_id, user_id');
		const { data: seasons } = await admin.from('seasons').select('group_id, start_date, end_date');
		const seasonOn = (id: string, day: string) => {
			const groups = (members ?? []).filter((m) => m.user_id === id).map((m) => m.group_id);
			return (seasons ?? []).some((s) => groups.includes(s.group_id) && s.start_date <= day && day <= s.end_date);
		};
		for (const [list, kind] of [[waking, 'energy'], [evening, 'martha']] as const) {
			for (const p of list) {
				const today = localDay(now, p.time_zone || 'Australia/Melbourne');
				if (!seasonOn(p.id, today)) continue;
				const { data: c } = await admin.from('check_ins').select('energy, whole_foods').eq('user_id', p.id).eq('date', today).maybeSingle();
				if (kind === 'energy' ? c?.energy != null : c?.whole_foods != null) continue;
				const { error: dup } = await admin.from('notifications_sent').insert({ key: `${kind}:${p.id}:${today}` });
				if (dup) continue;
				const n = Math.floor(Math.random() * 1000);
				const got = await deliver(admin, p.id, kind === 'energy' ? energyAsk({ date: today }, n) : marthaAsk({ date: today }, n), { keep: false });
				sent += got;
				if (kind === 'energy') mornings++;
				else marthas++;
			}
		}
	}

	// ---- Videos are kept for 60 days ---------------------------------------------
	// Keeps storage inside the free tier. The post and its still frame stay;
	// the player says the video is no longer available.
	let videosCleared = 0;
	const { data: old } = await admin.rpc('old_videos', { days: 60 });
	const names = (old ?? []) as string[];
	if (names.length) {
		const { error: rmError } = await admin.storage.from('videos').remove(names);
		if (!rmError) videosCleared = names.length;
	}
	// ---- Sunday evening: Chet's weekly email (anyone with it on, muted or not) ----
	let emails = 0;
	try {
		emails = await sendSundayEmails(admin, now);
	} catch (e) {
		console.error('remind: weekly email:', e instanceof Error ? e.message : String(e));
	}

	return json({ checked: people?.length ?? 0, due, quiet, quests, recaps, goals, mornings, marthas, videosCleared, emails, sent });
});

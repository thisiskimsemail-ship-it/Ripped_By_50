// Gathers a group's week from the database and sends Chet's weekly email
// (weekly-email.ts builds it, mail.ts sends it). Used by the Sunday run in
// `remind`, and by the "send me a test" button (the weekly-email function).

import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';
import { buildWeeklyEmail, type PersonWeek, type Targets, type WeeklyPhoto } from './weekly-email.ts';
import { isGentle, localDay, localMinutes, shiftDay } from './rules.ts';
import { mondayOf, questForWeek, RECAP_TIME } from './quests.ts';
import { sendMail } from './mail.ts';

export const APP_URL = 'https://rippedby50.vercel.app';
const DEFAULT: Targets = { activeDays: 5, cardio: 2, weights: 2, martha: 4 };

type TargetRow = { user_id: string; week_start: string; active_days: number; cardio_sessions: number | null; weights_sessions: number | null; whole_food_days: number };
const targetsOn = (rows: TargetRow[], userId: string, monday: string): Targets => {
	const r = rows.filter((t) => t.user_id === userId && t.week_start <= monday).sort((a, b) => b.week_start.localeCompare(a.week_start))[0];
	return r ? { activeDays: r.active_days, cardio: r.cardio_sessions ?? 0, weights: r.weights_sessions ?? 0, martha: r.whole_food_days } : DEFAULT;
};

/** Build the group's Sunday letter (the same for everyone in it), for the week from Monday `weekStart`. */
export async function weeklyEmailFor(admin: SupabaseClient, userId: string, weekStart: string, now: Date, test = false) {
	const { data: mine } = await admin.from('group_members').select('group_id').eq('user_id', userId);
	const groupId = mine?.[0]?.group_id;
	if (!groupId) return null;
	const { data: members } = await admin.from('group_members').select('user_id').eq('group_id', groupId);
	const ids = (members ?? []).map((m) => m.user_id);
	const end = shiftDay(weekStart, 6);
	const [{ data: profiles }, { data: targets }, { data: acts }, { data: rests }, { data: checks }, { data: seasons }] = await Promise.all([
		admin.from('profiles').select('id, display_name, time_zone, roast_level, tough_week_until').in('id', ids),
		admin.from('weekly_targets').select('user_id, week_start, active_days, cardio_sessions, weights_sessions, whole_food_days').in('user_id', ids),
		admin.from('activities').select('id, user_id, date, minutes, type, photo_path').in('user_id', ids).gte('date', weekStart).lte('date', end),
		admin.from('rest_days').select('user_id, date').in('user_id', ids).gte('date', weekStart).lte('date', end),
		admin.from('check_ins').select('user_id, date, whole_foods, photo_path').in('user_id', ids).gte('date', weekStart).lte('date', end),
		admin.from('seasons').select('start_date, end_date').eq('group_id', groupId)
	]);
	const nextMonday = shiftDay(weekStart, 7);
	const people: PersonWeek[] = (profiles ?? []).map((p) => ({
		id: p.id,
		name: p.display_name || 'Your friend',
		targets: targetsOn((targets ?? []) as TargetRow[], p.id, weekStart),
		next: targetsOn((targets ?? []) as TargetRow[], p.id, nextMonday),
		activities: (acts ?? []).filter((a) => a.user_id === p.id).map((a) => ({ date: a.date, minutes: a.minutes, type: a.type })),
		restDays: (rests ?? []).filter((r) => r.user_id === p.id).map((r) => r.date),
		marthaDays: (checks ?? []).filter((c) => c.user_id === p.id && c.whole_foods === 'yes').map((c) => c.date),
		gentle: isGentle(p, now)
	}));
	const season = (seasons ?? []).find((s) => s.start_date <= end && weekStart <= s.end_date);
	const inSeason = season ? (weekStart < season.start_date ? season.start_date : weekStart) : weekStart;
	const week = questForWeek(season, inSeason)?.week ?? null;
	const photos = await weekPhotos(admin, people, acts ?? [], checks ?? []);
	return buildWeeklyEmail({ people, weekStart, week, seasonEnd: season?.end_date ?? null, photos, appUrl: APP_URL, test });
}

const TYPE_WORDS: Record<string, string> = { walk: 'Walk', run: 'Run', yoga: 'Yoga', weights: 'Weights', swim: 'Swim', bike: 'Ride', row: 'Row', other: 'Session' };

/**
 * The week's two highlight photos: session and check-in photos with the most
 * reactions (newest first on a tie), at most one per person while there's a
 * choice. Links last 60 days, long enough to open the email later. The email
 * only ever goes to the group, who can see these photos in the app anyway.
 */
async function weekPhotos(
	admin: SupabaseClient,
	people: PersonWeek[],
	acts: { id: string; user_id: string; date: string; minutes: number; type: string; photo_path: string | null }[],
	checks: { user_id: string; date: string; photo_path: string | null }[]
): Promise<WeeklyPhoto[]> {
	const items = [
		...acts.filter((a) => a.photo_path).map((a) => ({ kind: 'activity', id: a.id, user: a.user_id, date: a.date, path: a.photo_path!, caption: `${TYPE_WORDS[a.type] ?? 'Session'}, ${a.minutes} min` })),
		...checks.filter((c) => c.photo_path).map((c) => ({ kind: 'checkin', id: `${c.user_id}:${c.date}`, user: c.user_id, date: c.date, path: c.photo_path!, caption: 'Check-in' }))
	];
	if (!items.length) return [];
	const { data: reactions } = await admin.from('reactions').select('target_kind, target_id').in('target_id', items.map((i) => i.id));
	const cheers = (i: (typeof items)[number]) => (reactions ?? []).filter((r) => r.target_kind === i.kind && r.target_id === i.id).length;
	const ranked = items.sort((a, b) => cheers(b) - cheers(a) || b.date.localeCompare(a.date));
	const chosen: typeof items = [];
	for (const i of ranked) if (chosen.length < 2 && !chosen.some((c) => c.user === i.user)) chosen.push(i);
	for (const i of ranked) if (chosen.length < 2 && !chosen.includes(i)) chosen.push(i);
	const out: WeeklyPhoto[] = [];
	for (const i of chosen) {
		const { data } = await admin.storage.from('log-photos').createSignedUrl(i.path, 60 * 24 * 60 * 60);
		if (data?.signedUrl) out.push({ url: data.signedUrl, by: people.find((p) => p.id === i.user)?.name ?? 'Someone', caption: i.caption });
	}
	return out;
}

/** Send one person their email. */
export async function sendWeeklyEmail(admin: SupabaseClient, userId: string, weekStart: string, now: Date, test = false): Promise<'sent' | 'no-group' | 'no-address' | 'failed'> {
	const { data: who } = await admin.auth.admin.getUserById(userId);
	const to = who?.user?.email;
	if (!to) return 'no-address';
	const mail = await weeklyEmailFor(admin, userId, weekStart, now, test);
	if (!mail) return 'no-group';
	return (await sendMail(to, mail)) ? 'sent' : 'failed';
}

/**
 * The Sunday run, from `remind` every 15 minutes: anyone with the weekly
 * email on, whose own Sunday has reached recap time, gets it once. If a send
 * fails it is tried again on the next run, until midnight.
 */
export async function sendSundayEmails(admin: SupabaseClient, now: Date): Promise<number> {
	const { data: people } = await admin.from('profiles').select('id, time_zone, weekly_email').eq('weekly_email', true);
	const [h, m] = RECAP_TIME.split(':').map(Number);
	let sent = 0;
	for (const p of people ?? []) {
		const tz = p.time_zone || 'Australia/Melbourne';
		const today = localDay(now, tz);
		const monday = mondayOf(today);
		if (shiftDay(monday, 6) !== today || localMinutes(now, tz) < h * 60 + m) continue;
		const key = `email:weekly:${p.id}:${monday}`;
		const { data: done } = await admin.from('notifications_sent').select('key').eq('key', key).maybeSingle();
		if (done) continue;
		if ((await sendWeeklyEmail(admin, p.id, monday, now)) === 'sent') {
			await admin.from('notifications_sent').insert({ key });
			sent++;
		}
	}
	return sent;
}

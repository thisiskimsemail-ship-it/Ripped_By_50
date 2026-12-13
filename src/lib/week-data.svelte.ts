/**
 * Anyone's week or streak, worked out from the app's own data. Used by Home,
 * the quests and the Sunday recap so they always agree with each other.
 */

import { app } from './app-state.svelte.ts';
import { addDays, type LocalDate } from './core/dates.ts';
import { summariseWeek } from './core/points.ts';
import { computeStreak } from './core/streak.ts';
import { logs } from './logs.svelte.ts';
import { groupTargets } from './quest-data.svelte.ts';

/** Someone's streak as it stood on `today`. */
export function streakFor(userId: string, today: LocalDate) {
	const acts = logs.activities.filter((a) => a.user_id === userId && a.date <= today);
	const first = acts.reduce<LocalDate | null>((min, a) => (!min || a.date < min ? a.date : min), null);
	// Once the season is on, counting starts on its first day: warm-up sessions
	// from before it don't carry a streak in. Before the season, your first log does.
	const seasonStart = app.season?.start_date ?? today;
	const startDate = today >= seasonStart ? seasonStart : first && first < today ? first : today;
	return computeStreak({
		activities: acts,
		passDays: logs.restDays.filter((r) => r.user_id === userId && r.date <= today).map((r) => r.date),
		today,
		startDate,
		passesPerWeek: userId === app.userId ? app.profile?.passes_per_week : undefined
	});
}

/** Someone's week against their own targets. `asOf` is today, or the Sunday for a finished week. */
export function weekSummaryFor(userId: string, weekStart: LocalDate, asOf: LocalDate) {
	const end = addDays(weekStart, 6);
	const inWeek = (d: LocalDate) => d >= weekStart && d <= end;
	const streak = streakFor(userId, asOf < end ? asOf : end);
	const targets = groupTargets.for(userId, weekStart);
	const summary = summariseWeek({
		weekStart,
		targets,
		activities: logs.activities.filter((a) => a.user_id === userId && inWeek(a.date)),
		checkIns: logs.checkIns.filter((c) => c.user_id === userId && inWeek(c.date) && c.whole_foods).map((c) => ({ date: c.date, wholeFoods: c.whole_foods! })),
		dayStatuses: streak.days
	});
	return { targets, summary, streak: streak.current };
}

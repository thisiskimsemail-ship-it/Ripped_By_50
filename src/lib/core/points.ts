/**
 * Weekly points and the weekly result (BRIEF.md §5, "Points and the weekly result").
 *
 * - 1 point per active day.
 * - 1 point per whole-foods day. ★ Only a "yes" counts; "partly" doesn't score.
 * - 3 bonus points for hitting every weekly target.
 * - The week is won on percentage of your OWN targets, never raw points, so
 *   being fitter or doing more than someone else never wins on its own.
 * - Highest percentage wins. A tie means everyone tied wins.
 *
 * ★ Decisions worth Kim confirming:
 * - A "longer session" is one of 30 minutes or more. The two session goals count
 *   those: cardio (walk, run, swim, ride, row) and weights. Yoga and "other" count
 *   for neither. (They replaced a single "longer sessions" goal on 14 Dec 2026.)
 * - Rest-pass days count towards the active-days target (that's what the pass
 *   protects) but don't earn the active-day point.
 * - Each target's progress is capped at 100%, and the week's percentage is the
 *   average across the targets you set (a target of 0 is skipped).
 *
 * Shared sessions (count double) and busy-week mode are Stage 2.
 */

import { addDays, dateRange, type LocalDate } from './dates';
import { ACTIVE_DAY_MINUTES, minutesByDay, type DayStatus } from './streak';

export const LONG_SESSION_MINUTES = 30;
/** Kinds of session that count towards the cardio goal. */
export const CARDIO_TYPES: readonly string[] = ['walk', 'run', 'swim', 'bike', 'row'];
export const WEIGHTS_TYPE = 'weights';
export const POINTS_PER_ACTIVE_DAY = 1;
export const POINTS_PER_WHOLE_FOODS_DAY = 1;
export const ALL_TARGETS_BONUS = 3;

export type WholeFoods = 'yes' | 'partly' | 'no';

export interface WeeklyTargets {
	activeDays: number; // 0–7
	cardioSessions: number; // cardio sessions of LONG_SESSION_MINUTES or more
	weightsSessions: number; // weights sessions of LONG_SESSION_MINUTES or more
	wholeFoodDays: number; // 0–7
}

export interface WeekInput {
	/** The Monday this week starts on (person's own time zone). */
	weekStart: LocalDate;
	targets: WeeklyTargets;
	activities: { date: LocalDate; minutes: number; type?: string }[];
	checkIns: { date: LocalDate; wholeFoods: WholeFoods }[];
	/** Day statuses from computeStreak, so rest passes are recognised. */
	dayStatuses?: Map<LocalDate, DayStatus>;
}

export interface WeekSummary {
	activeDays: number;
	restDays: number;
	longSessions: number;
	cardioSessions: number;
	weightsSessions: number;
	wholeFoodDays: number;
	points: number;
	hitAllTargets: boolean;
	/** 0 to 1: average progress across the targets set. */
	percent: number;
}

export function summariseWeek(input: WeekInput): WeekSummary {
	const days = dateRange(input.weekStart, addDays(input.weekStart, 6));
	const inWeek = new Set(days);

	const weekActivities = input.activities.filter((a) => inWeek.has(a.date));
	const minutes = minutesByDay(weekActivities);

	const activeDays = days.filter((d) => (minutes.get(d) ?? 0) >= ACTIVE_DAY_MINUTES).length;
	const restDays = days.filter((d) => input.dayStatuses?.get(d) === 'rest').length;
	const long = weekActivities.filter((a) => a.minutes >= LONG_SESSION_MINUTES);
	const longSessions = long.length;
	const cardioSessions = long.filter((a) => CARDIO_TYPES.includes(a.type ?? '')).length;
	const weightsSessions = long.filter((a) => a.type === WEIGHTS_TYPE).length;

	// One check-in per day; if there are several, the last one wins.
	const foodByDay = new Map<LocalDate, WholeFoods>();
	for (const c of input.checkIns) if (inWeek.has(c.date)) foodByDay.set(c.date, c.wholeFoods);
	const wholeFoodDays = [...foodByDay.values()].filter((v) => v === 'yes').length;

	const t = input.targets;
	const progress: number[] = [];
	if (t.activeDays > 0) progress.push(Math.min(1, (activeDays + restDays) / t.activeDays));
	if (t.cardioSessions > 0) progress.push(Math.min(1, cardioSessions / t.cardioSessions));
	if (t.weightsSessions > 0) progress.push(Math.min(1, weightsSessions / t.weightsSessions));
	if (t.wholeFoodDays > 0) progress.push(Math.min(1, wholeFoodDays / t.wholeFoodDays));

	const percent = progress.length ? progress.reduce((a, b) => a + b, 0) / progress.length : 0;
	const hitAllTargets = progress.length > 0 && progress.every((p) => p >= 1);

	const points =
		activeDays * POINTS_PER_ACTIVE_DAY +
		wholeFoodDays * POINTS_PER_WHOLE_FOODS_DAY +
		(hitAllTargets ? ALL_TARGETS_BONUS : 0);

	return { activeDays, restDays, longSessions, cardioSessions, weightsSessions, wholeFoodDays, points, hitAllTargets, percent };
}

export interface WeeklyResult<Id extends string = string> {
	/** Everyone with the top percentage. More than one means a tie. */
	winners: Id[];
	tie: boolean;
	ranking: { id: Id; percent: number; points: number }[];
}

/** Compare people by percentage of their own targets. */
export function weeklyResult<Id extends string>(
	people: { id: Id; summary: WeekSummary }[]
): WeeklyResult<Id> {
	const ranking = people
		.map((p) => ({ id: p.id, percent: p.summary.percent, points: p.summary.points }))
		.sort((a, b) => b.percent - a.percent);
	if (ranking.length === 0) return { winners: [], tie: false, ranking };

	// Percentages are averages of fractions, so compare with a little tolerance.
	const top = ranking[0].percent;
	const winners = ranking.filter((r) => Math.abs(r.percent - top) < 1e-9).map((r) => r.id);
	return { winners, tie: winners.length > 1, ranking };
}

/**
 * Streaks, rest-day passes and "never miss twice" (BRIEF.md §5).
 *
 * Rules as built (decisions marked ★ are worth Kim confirming):
 * - An active day is one with at least 10 minutes of exercise in total that
 *   day, from any mix of sessions and sources.
 * - The streak counts consecutive active days.
 * - Today never breaks the streak while it's still today. If you haven't moved
 *   yet, your streak is whatever it was at the end of yesterday.
 * - Each week (Monday to Sunday) has an allowance of rest-day passes (0 to 2).
 *   Unused passes don't roll over.
 * - A pass can be taken on purpose for a day. ★ A missed day is also covered
 *   automatically if that week still has a pass left, so nobody loses a streak
 *   for forgetting to press a button.
 * - ★ A rest day keeps the streak alive but doesn't add to the count.
 * - ★ A missed day with no pass left resets the streak to 0.
 * - Two missed days in a row (with no pass) is the "never miss twice" moment:
 *   the friends get told so they can check in.
 * - Days before someone's start date are ignored: no misses before you began.
 */

import { addDays, dateRange, weekStart, type LocalDate } from './dates';

export const ACTIVE_DAY_MINUTES = 10;
export const DEFAULT_PASSES_PER_WEEK = 1;
export const MIN_PASSES_PER_WEEK = 0;
export const MAX_PASSES_PER_WEEK = 2;

export type DayStatus = 'active' | 'rest' | 'missed' | 'pending';

export interface ActivityLike {
	date: LocalDate;
	minutes: number;
}

export interface StreakInput {
	/** Every logged session for this person (manual and Apple Health). */
	activities: ActivityLike[];
	/** Days the person chose to use a rest pass on. */
	passDays?: LocalDate[];
	/** Today, in the person's own time zone. */
	today: LocalDate;
	/** First day that counts (e.g. the day they joined or the season start). */
	startDate: LocalDate;
	/** Rest passes per week, 0 to 2. */
	passesPerWeek?: number;
}

export interface StreakResult {
	/** Consecutive active days, not counting today unless today is done. */
	current: number;
	/** The longest streak in the whole history. */
	best: number;
	/** Status of each day from startDate to today. */
	days: Map<LocalDate, DayStatus>;
	todayStatus: DayStatus;
	/** Passes still available this week. */
	passesLeftThisWeek: number;
	/** Missed days in a row ending yesterday (0 if yesterday was fine). */
	missedInARow: number;
	/** True when the friends should get the "check in on them" message. */
	neverMissTwice: boolean;
}

export function clampPasses(n: number): number {
	return Math.min(MAX_PASSES_PER_WEEK, Math.max(MIN_PASSES_PER_WEEK, Math.floor(n)));
}

/** Minutes per day, summed across all sessions. */
export function minutesByDay(activities: ActivityLike[]): Map<LocalDate, number> {
	const totals = new Map<LocalDate, number>();
	for (const a of activities) {
		if (!(a.minutes > 0)) continue;
		totals.set(a.date, (totals.get(a.date) ?? 0) + a.minutes);
	}
	return totals;
}

export function computeStreak(input: StreakInput): StreakResult {
	const { today, startDate } = input;
	const allowance = clampPasses(input.passesPerWeek ?? DEFAULT_PASSES_PER_WEEK);
	const minutes = minutesByDay(input.activities);
	const chosenPasses = new Set(input.passDays ?? []);

	const days = new Map<LocalDate, DayStatus>();
	const passesUsed = new Map<LocalDate, number>(); // keyed by week start

	const usePass = (date: LocalDate): boolean => {
		const wk = weekStart(date);
		const used = passesUsed.get(wk) ?? 0;
		if (used >= allowance) return false;
		passesUsed.set(wk, used + 1);
		return true;
	};

	let current = 0;
	let best = 0;
	let missedRun = 0;

	for (const date of dateRange(startDate, today)) {
		const isToday = date === today;
		const active = (minutes.get(date) ?? 0) >= ACTIVE_DAY_MINUTES;
		let status: DayStatus;

		if (active) {
			status = 'active';
		} else if (chosenPasses.has(date) && usePass(date)) {
			status = 'rest';
		} else if (isToday) {
			// The day isn't over. Don't spend a pass or break anything yet.
			status = 'pending';
		} else if (usePass(date)) {
			status = 'rest';
		} else {
			status = 'missed';
		}

		days.set(date, status);

		if (status === 'active') {
			current += 1;
			missedRun = 0;
		} else if (status === 'rest') {
			missedRun = 0;
		} else if (status === 'missed') {
			current = 0;
			missedRun += 1;
		}
		// 'pending' (today, not done yet) changes nothing.
		best = Math.max(best, current);
	}

	const todayStatus = days.get(today) ?? 'pending';
	const yesterday = addDays(today, -1);
	const missedInARow = days.get(yesterday) === 'missed' ? missedRun : 0;
	const thisWeek = weekStart(today);

	return {
		current,
		best,
		days,
		todayStatus,
		passesLeftThisWeek: Math.max(0, allowance - (passesUsed.get(thisWeek) ?? 0)),
		missedInARow,
		neverMissTwice: missedInARow >= 2
	};
}

/** Streak milestones that get the full celebration screen (DESIGN.md §7). */
export const MILESTONES = [7, 14, 30, 50, 100] as const;

/** The milestone just reached, if logging moved the streak from `before` to `after`. */
export function milestoneReached(before: number, after: number): number | null {
	if (after <= before) return null;
	const hit = MILESTONES.filter((m) => m > before && m <= after);
	return hit.length ? hit[hit.length - 1] : null;
}

/**
 * The days on which a streak reached a milestone, given each day's status in
 * date order (as `computeStreak` returns them). Rest-pass days keep the
 * streak alive but don't add to it. A missed day starts the count again.
 */
export function milestoneHits(days: Iterable<[LocalDate, DayStatus]>): { date: LocalDate; days: number }[] {
	const hits: { date: LocalDate; days: number }[] = [];
	let run = 0;
	for (const [date, status] of days) {
		if (status === 'active') {
			run += 1;
			if ((MILESTONES as readonly number[]).includes(run)) hits.push({ date, days: run });
		} else if (status === 'missed') run = 0;
	}
	return hits;
}

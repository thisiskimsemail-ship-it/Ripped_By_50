/**
 * Weekly targets. Each saved row applies from its week_start (a Monday)
 * until the next saved row. A change made mid-week starts next Monday, so
 * nobody can move the goalposts during a week (BRIEF.md §5).
 */

import { addDays, weekStart, type LocalDate } from './core/dates';
import type { WeeklyTargets } from './core/points';

export interface TargetRow {
	week_start: LocalDate;
	active_days: number;
	cardio_sessions: number;
	weights_sessions: number;
	whole_food_days: number;
}

export const DEFAULT_TARGETS: WeeklyTargets = { activeDays: 5, cardioSessions: 2, weightsSessions: 2, wholeFoodDays: 4 };

export function toTargets(row: TargetRow): WeeklyTargets {
	return { activeDays: row.active_days, cardioSessions: row.cardio_sessions, weightsSessions: row.weights_sessions, wholeFoodDays: row.whole_food_days };
}

/** The targets in force for the week containing `date`, or null if none set yet. */
export function targetsFor(rows: TargetRow[], date: LocalDate): TargetRow | null {
	const wk = weekStart(date);
	return (
		rows
			.filter((r) => r.week_start <= wk)
			.sort((a, b) => b.week_start.localeCompare(a.week_start))[0] ?? null
	);
}

/**
 * Which Monday a change saved today takes effect from. Your very first targets
 * apply straight away (this week); after that, changes start next Monday.
 */
export function effectiveWeekForChange(rows: TargetRow[], today: LocalDate): LocalDate {
	const thisWeek = weekStart(today);
	return targetsFor(rows, today) ? addDays(thisWeek, 7) : thisWeek;
}

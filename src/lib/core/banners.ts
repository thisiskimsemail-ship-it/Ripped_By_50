/**
 * The group's weekly banners. A group can have several; a new one comes up
 * each Monday, in order, and the set goes round again when it runs out.
 */

import { daysBetween, weekStart, type LocalDate } from './dates.ts';

/** Banners in a group's folder are named weekly-1.jpg, weekly-2.jpg, ... */
export const WEEKLY_PREFIX = 'weekly-';

/** The Monday the rotation counts from (the start of Season 1). */
const FIRST_MONDAY = '2026-12-14' as LocalDate;

/** Which banner is up this week. `names` in any order; null if there are none. */
export function bannerForWeek(names: readonly string[], today: LocalDate): string | null {
	const number = (name: string) => Number(name.slice(WEEKLY_PREFIX.length).replace(/\D.*$/, ''));
	const sorted = names.filter((n) => n.startsWith(WEEKLY_PREFIX) && number(n) > 0).sort((a, b) => number(a) - number(b));
	if (!sorted.length) return null;
	const week = Math.floor(daysBetween(FIRST_MONDAY, weekStart(today)) / 7);
	return sorted[((week % sorted.length) + sorted.length) % sorted.length];
}

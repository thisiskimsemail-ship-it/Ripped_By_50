/**
 * Badges: working out each person's count, level and progress from the logs.
 * Pure functions, no network. The list and wording live in
 * supabase/functions/_shared/badges.ts so the server can share them.
 */

import { BADGES, type BadgeDef, type BadgeId } from '../../../supabase/functions/_shared/badges.ts';
import { daysBetween, type LocalDate } from './dates.ts';
import { LONG_SESSION_MINUTES } from './points.ts';

/** A comeback is the first session after this many days with nothing logged. */
export const COMEBACK_GAP_DAYS = 3;
/** Early Bird: logged before this hour on the person's own clock. */
export const EARLY_HOUR = 7;

export interface BadgeSession {
	date: LocalDate;
	minutes: number;
	type: string;
	/** The hour it was logged, on the person's own clock. Null when unknown (sent later by the watch, or logged for another day). */
	hour: number | null;
}

export interface BadgeInput {
	bestStreak: number;
	sessions: BadgeSession[];
	/** Weeks with every target hit. */
	fullWeeks: number;
	marthaDays: number;
	/** Reactions and comments given. */
	cheers: number;
	hasDog: boolean;
}

export interface BadgeState {
	def: BadgeDef;
	count: number;
	/** 0 (not yet) to 3. */
	level: number;
	/** The number the next level needs, or null at the top. */
	next: number | null;
	/** 0 to 1 towards the next level, from the last one. */
	progress: number;
}

/** How many times someone came back after a gap. The first ever session isn't a comeback. */
export function comebacks(dates: LocalDate[]): number {
	const days = [...new Set(dates)].sort();
	let n = 0;
	for (let i = 1; i < days.length; i++) if (daysBetween(days[i - 1], days[i]) > COMEBACK_GAP_DAYS) n++;
	return n;
}

export function badgeCounts(input: BadgeInput): Record<BadgeId, number> {
	const s = input.sessions;
	return {
		streak: input.bestStreak,
		regular: s.length,
		'long-haul': s.filter((x) => x.minutes >= LONG_SESSION_MINUTES).length,
		'clean-sweep': input.fullWeeks,
		martha: input.marthaDays,
		'cheer-squad': input.cheers,
		comeback: comebacks(s.map((x) => x.date)),
		'mixed-bag': new Set(s.map((x) => x.type)).size,
		'early-bird': s.filter((x) => x.hour !== null && x.hour < EARLY_HOUR).length,
		'best-friend': input.hasDog ? s.filter((x) => x.type === 'walk').length : 0
	};
}

export function levelFor(def: BadgeDef, count: number): number {
	return def.levels.filter((n) => count >= n).length;
}

/** Every badge this person can earn, with where they are on each. */
export function badgeStates(input: BadgeInput): BadgeState[] {
	const counts = badgeCounts(input);
	return BADGES.filter((def) => !def.dogOnly || input.hasDog).map((def) => {
		const count = counts[def.id];
		const level = levelFor(def, count);
		const next = level < 3 ? def.levels[level] : null;
		const from = level > 0 ? def.levels[level - 1] : 0;
		return { def, count, level, next, progress: next === null ? 1 : Math.max(0, Math.min(1, (count - from) / (next - from))) };
	});
}

export type SeenLevels = Partial<Record<BadgeId, number>>;

/**
 * Levels reached since this phone last looked, biggest first. The first
 * time a phone looks (`seen` is null) nothing is new: what is already
 * earned just sits on the shelf.
 */
export function newUnlocks(seen: SeenLevels | null, states: BadgeState[]): { id: BadgeId; level: number }[] {
	if (!seen) return [];
	return states
		.filter((s) => s.level > (seen[s.def.id] ?? 0))
		.map((s) => ({ id: s.def.id, level: s.level }))
		.sort((a, b) => b.level - a.level);
}

export const seenFrom = (states: BadgeState[]): SeenLevels => Object.fromEntries(states.map((s) => [s.def.id, s.level]));

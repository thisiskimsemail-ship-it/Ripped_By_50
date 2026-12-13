// Rules for workouts arriving from Apple Health through an Apple Shortcut.
// Plain TypeScript with no imports, so the same file runs inside the Supabase
// function and in the app's tests.
//
// Shortcuts sends values as text in whatever shape the phone likes, so
// everything here is forgiving about format.

export type ActivityType = 'walk' | 'run' | 'yoga' | 'weights' | 'swim' | 'bike' | 'row' | 'other';

/** Turn an Apple workout name ("Traditional Strength Training") into one of ours. */
export function mapWorkoutType(name: unknown): ActivityType {
	const n = String(name ?? '').toLowerCase();
	if (/walk|hik/.test(n)) return 'walk';
	if (/run|jog/.test(n)) return 'run';
	if (/yoga|pilates|mind and body|flexib|stretch/.test(n)) return 'yoga';
	if (/strength|weight|core training|functional/.test(n)) return 'weights';
	if (/swim/.test(n)) return 'swim';
	if (/\brow/.test(n)) return 'row';
	if (/cycl|bik|ride/.test(n)) return 'bike';
	return 'other';
}

/**
 * Minutes from whatever Shortcuts sends: a number of minutes (30), a clock
 * ("30:12" or "1:05:30"), or words ("1 hr 5 min", "45 minutes", "1800 sec").
 * Returns null if it can't be understood.
 */
export function parseMinutes(value: unknown): number | null {
	if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? Math.round(value) : null;
	const text = String(value ?? '').trim().toLowerCase();
	if (!text) return null;
	if (/^\d+(\.\d+)?$/.test(text)) return Math.round(Number(text)) || null;
	const clock = text.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
	if (clock) {
		const [a, b, c] = [Number(clock[1]), Number(clock[2]), clock[3] === undefined ? null : Number(clock[3])];
		const seconds = c === null ? a * 60 + b : a * 3600 + b * 60 + c;
		return Math.round(seconds / 60) || null;
	}
	let seconds = 0;
	let found = false;
	for (const [, num, unit] of text.matchAll(/(\d+(?:\.\d+)?)\s*(h|m|s)[a-z]*/g)) {
		found = true;
		seconds += Number(num) * (unit === 'h' ? 3600 : unit === 'm' ? 60 : 1);
	}
	return found ? Math.round(seconds / 60) || null : null;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const pad = (n: number) => String(n).padStart(2, '0');

function localDate(instant: Date, timeZone: string): string {
	const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(instant);
	const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
	return `${get('year')}-${get('month')}-${get('day')}`;
}

/**
 * The day a workout started, as YYYY-MM-DD in the person's own time zone.
 * - A full timestamp with an offset ("2026-12-14T06:10:00+11:00") is an exact
 *   moment, so it's converted to the person's time zone.
 * - Anything without an offset ("14 Dec 2026 at 6:10 am", "2026-12-14 06:10")
 *   is what the phone's clock said, so the date is taken as written.
 * Returns null if it can't be understood.
 */
export function workoutDate(start: unknown, timeZone: string): string | null {
	const text = String(start ?? '').trim();
	if (!text) return null;
	if (/^\d{4}-\d{2}-\d{2}T.*(z|[+-]\d{2}:?\d{2})$/i.test(text)) {
		const instant = new Date(text);
		return Number.isNaN(instant.getTime()) ? null : localDate(instant, timeZone);
	}
	const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
	if (iso) return valid(Number(iso[1]), Number(iso[2]), Number(iso[3]));
	// "14 Dec 2026 …" or "14 December 2026 …"
	const dmy = text.match(/^(\d{1,2})\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})/i);
	if (dmy) return valid(Number(dmy[3]), MONTHS.indexOf(dmy[2].toLowerCase()) + 1, Number(dmy[1]));
	// "Dec 14, 2026 …"
	const mdy = text.match(/^([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/i);
	if (mdy) return valid(Number(mdy[3]), MONTHS.indexOf(mdy[1].toLowerCase()) + 1, Number(mdy[2]));
	// "14/12/2026" (day first, as in Australia)
	const slash = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
	if (slash) return valid(Number(slash[3]), Number(slash[2]), Number(slash[1]));
	return null;
}

function valid(y: number, m: number, d: number): string | null {
	if (m < 1 || m > 12 || d < 1 || d > 31) return null;
	const check = new Date(Date.UTC(y, m - 1, d));
	return check.getUTCMonth() === m - 1 ? `${y}-${pad(m)}-${pad(d)}` : null;
}

/** Days from a to b (both YYYY-MM-DD). */
function daysBetween(a: string, b: string): number {
	return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Same rule as hand logging: today or the two days before, in the person's time zone. */
export function inImportWindow(date: string, now: Date, timeZone: string): boolean {
	const gap = daysBetween(date, localDate(now, timeZone));
	return gap >= 0 && gap <= 2;
}

/**
 * A stable id for a workout, so the same one sent twice is saved once.
 * Uses Apple's own id when the Shortcut sends it; otherwise the start time
 * and type, which don't change between sends.
 */
export function healthId(workout: { id?: unknown; start?: unknown; type?: unknown }): string {
	const own = String(workout.id ?? '').trim();
	if (own) return own.slice(0, 120);
	return `${String(workout.start ?? '').trim()}|${String(workout.type ?? '').trim().toLowerCase()}`.slice(0, 120);
}

export interface Logged {
	date: string;
	type: string;
	minutes: number;
	source: string;
}

/**
 * True if this Health workout is one the person already logged by hand: same
 * day, close in length (within 5 minutes or 25%, whichever is more), and the
 * same type, or either side is "other". Each hand log can only match once.
 */
export function matchesManual(workout: { date: string; type: string; minutes: number }, manual: Logged): boolean {
	if (manual.source !== 'manual' || manual.date !== workout.date) return false;
	if (manual.type !== workout.type && manual.type !== 'other' && workout.type !== 'other') return false;
	const slack = Math.max(5, Math.round(Math.max(manual.minutes, workout.minutes) * 0.25));
	return Math.abs(manual.minutes - workout.minutes) <= slack;
}

export interface Incoming {
	health_id: string;
	date: string;
	type: ActivityType;
	minutes: number;
	distance_km: number | null;
}

export type Decision = { action: 'save'; workout: Incoming } | { action: 'skip'; reason: string };

/**
 * Decide what to do with each workout in a batch. `existing` is what the
 * person already has for those days (hand logs and earlier imports).
 */
export function decide(raw: Record<string, unknown>[], existing: (Logged & { health_id: string | null })[], now: Date, timeZone: string): Decision[] {
	const seen = new Set(existing.map((e) => e.health_id).filter(Boolean) as string[]);
	const unmatched = existing.filter((e) => e.source === 'manual');
	return raw.map((w): Decision => {
		const minutes = parseMinutes(w.minutes ?? w.duration);
		if (!minutes) return { action: 'skip', reason: "couldn't read how long it was" };
		const date = workoutDate(w.start ?? w.date, timeZone);
		if (!date) return { action: 'skip', reason: "couldn't read the date" };
		if (!inImportWindow(date, now, timeZone)) return { action: 'skip', reason: 'outside the three-day window' };
		const type = mapWorkoutType(w.type);
		const id = healthId(w);
		if (seen.has(id)) return { action: 'skip', reason: 'already imported' };
		const twin = unmatched.findIndex((m) => matchesManual({ date, type, minutes }, m));
		if (twin >= 0) {
			unmatched.splice(twin, 1);
			return { action: 'skip', reason: 'already logged by hand' };
		}
		seen.add(id);
		const km = Number(String(w.distance_km ?? w.distance ?? '').replace(/[^\d.]/g, ''));
		return {
			action: 'save',
			workout: { health_id: id, date, type, minutes: Math.min(600, minutes), distance_km: km > 0 && km <= 500 ? Math.round(km * 100) / 100 : null }
		};
	});
}

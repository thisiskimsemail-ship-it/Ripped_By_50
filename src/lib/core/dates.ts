/**
 * Calendar dates in each person's own time zone.
 *
 * Everything in the rules works on a "local date": a plain 'YYYY-MM-DD' string
 * for the day as the person experienced it. A workout at 11:55pm in Melbourne
 * belongs to that Melbourne day, wherever the server happens to be.
 *
 * Local dates are compared and stepped with plain calendar arithmetic (done in
 * UTC internally), so daylight-saving changes can never skip or repeat a day.
 */

export type LocalDate = string; // 'YYYY-MM-DD'

export const DEFAULT_TIME_ZONE = 'Australia/Melbourne';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function isLocalDate(value: string): value is LocalDate {
	if (!ISO.test(value)) return false;
	const d = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function toUtc(date: LocalDate): Date {
	if (!isLocalDate(date)) throw new Error(`Not a valid date: ${date}`);
	return new Date(`${date}T00:00:00Z`);
}

function fromUtc(d: Date): LocalDate {
	return d.toISOString().slice(0, 10);
}

/** The calendar date of a moment in time, in the given time zone. */
export function localDateOf(instant: Date, timeZone: string = DEFAULT_TIME_ZONE): LocalDate {
	// en-CA formats as YYYY-MM-DD.
	return new Intl.DateTimeFormat('en-CA', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(instant);
}

export function addDays(date: LocalDate, days: number): LocalDate {
	const d = toUtc(date);
	d.setUTCDate(d.getUTCDate() + days);
	return fromUtc(d);
}

/** Whole days from `a` to `b` (positive if `b` is later). */
export function daysBetween(a: LocalDate, b: LocalDate): number {
	return Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / 86_400_000);
}

/** 0 = Monday … 6 = Sunday. Weeks run Monday to Sunday. */
export function weekdayIndex(date: LocalDate): number {
	return (toUtc(date).getUTCDay() + 6) % 7;
}

/** The Monday that starts the week containing `date`. */
export function weekStart(date: LocalDate): LocalDate {
	return addDays(date, -weekdayIndex(date));
}

/** Every date from `from` to `to`, inclusive. Empty if `to` is before `from`. */
export function dateRange(from: LocalDate, to: LocalDate): LocalDate[] {
	const n = daysBetween(from, to);
	const out: LocalDate[] = [];
	for (let i = 0; i <= n; i++) out.push(addDays(from, i));
	return out;
}

/** How many days back a person may log for: today plus the previous two days. */
export const LOG_WINDOW_DAYS = 2;

/** Can a session be logged (or edited) for `date`, given today's local date? */
export function canLogFor(date: LocalDate, today: LocalDate): boolean {
	const back = daysBetween(date, today);
	return back >= 0 && back <= LOG_WINDOW_DAYS;
}

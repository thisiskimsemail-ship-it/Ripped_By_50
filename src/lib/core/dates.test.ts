import { describe, expect, it } from 'vitest';
import {
	addDays,
	canLogFor,
	dateRange,
	daysBetween,
	isLocalDate,
	localDateOf,
	weekStart,
	weekdayIndex
} from './dates';

describe('localDateOf: which day a moment belongs to', () => {
	const MEL = 'Australia/Melbourne'; // AEDT, UTC+11, all of Season 1

	it('11:55pm in Melbourne is still that day', () => {
		// 23:55 AEDT on Mon 14 Dec = 12:55 UTC
		expect(localDateOf(new Date('2026-12-14T12:55:00Z'), MEL)).toBe('2026-12-14');
	});

	it('12:05am in Melbourne is the next day, even though UTC is still the day before', () => {
		// 00:05 AEDT on Tue 15 Dec = 13:05 UTC on Mon 14 Dec
		expect(localDateOf(new Date('2026-12-14T13:05:00Z'), MEL)).toBe('2026-12-15');
	});

	it('the same moment is a different day for friends in different time zones', () => {
		const moment = new Date('2026-12-14T20:00:00Z');
		expect(localDateOf(moment, MEL)).toBe('2026-12-15'); // 7am Tue
		expect(localDateOf(moment, 'Australia/Perth')).toBe('2026-12-15'); // 4am Tue
		expect(localDateOf(moment, 'America/Los_Angeles')).toBe('2026-12-14'); // 12pm Mon
	});

	it('defaults to Melbourne', () => {
		expect(localDateOf(new Date('2026-12-14T13:05:00Z'))).toBe('2026-12-15');
	});

	it('handles the night daylight saving ends', () => {
		// Melbourne clocks go back at 3am AEDT on Sun 4 Apr 2027.
		expect(localDateOf(new Date('2027-04-03T15:30:00Z'), MEL)).toBe('2027-04-04'); // 2:30am AEDT
		expect(localDateOf(new Date('2027-04-04T13:30:00Z'), MEL)).toBe('2027-04-04'); // 11:30pm AEST
		expect(localDateOf(new Date('2027-04-04T14:30:00Z'), MEL)).toBe('2027-04-05'); // 12:30am AEST
	});
});

describe('calendar arithmetic', () => {
	it('steps across months, years and daylight saving without skipping days', () => {
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
		expect(addDays('2027-04-03', 2)).toBe('2027-04-05');
		expect(addDays('2026-10-03', 2)).toBe('2026-10-05'); // clocks go forward 4 Oct
	});

	it('counts days between dates', () => {
		expect(daysBetween('2026-12-14', '2027-03-14')).toBe(90);
		expect(daysBetween('2026-12-15', '2026-12-14')).toBe(-1);
	});

	it('lists a range inclusive of both ends', () => {
		expect(dateRange('2026-12-30', '2027-01-02')).toEqual([
			'2026-12-30',
			'2026-12-31',
			'2027-01-01',
			'2027-01-02'
		]);
		expect(dateRange('2026-12-15', '2026-12-14')).toEqual([]);
	});

	it('rejects invalid dates', () => {
		expect(isLocalDate('2026-02-30')).toBe(false);
		expect(isLocalDate('14/12/2026')).toBe(false);
		expect(isLocalDate('2026-12-14')).toBe(true);
		expect(() => addDays('nope', 1)).toThrow();
	});
});

describe('weeks run Monday to Sunday', () => {
	it('Season 1 starts on a Monday', () => {
		expect(weekdayIndex('2026-12-14')).toBe(0);
	});

	it('Sunday belongs to the week that started the Monday before', () => {
		expect(weekStart('2026-12-20')).toBe('2026-12-14');
		expect(weekStart('2026-12-21')).toBe('2026-12-21');
		expect(weekStart('2027-01-01')).toBe('2026-12-28');
	});
});

describe('logging window: today or the previous two days', () => {
	const today = '2026-12-16';
	it('allows today, yesterday and the day before', () => {
		expect(canLogFor('2026-12-16', today)).toBe(true);
		expect(canLogFor('2026-12-15', today)).toBe(true);
		expect(canLogFor('2026-12-14', today)).toBe(true);
	});
	it('refuses three days ago and the future', () => {
		expect(canLogFor('2026-12-13', today)).toBe(false);
		expect(canLogFor('2026-12-17', today)).toBe(false);
	});
});

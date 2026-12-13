import { describe, expect, it } from 'vitest';
import { addDays, dateRange, localDateOf, type LocalDate } from './dates';
import { clampPasses, computeStreak, milestoneHits, milestoneReached } from './streak';

const START = '2026-12-14'; // Mon, Season 1 day 1

/** 20-minute sessions on each given date. */
const on = (...dates: LocalDate[]) => dates.map((date) => ({ date, minutes: 20 }));
const everyDay = (from: LocalDate, to: LocalDate) => on(...dateRange(from, to));

describe('active days', () => {
	it('10 minutes counts, 9 does not', () => {
		const r = computeStreak({
			activities: [
				{ date: START, minutes: 10 },
				{ date: '2026-12-15', minutes: 9 }
			],
			today: '2026-12-15',
			startDate: START
		});
		expect(r.days.get(START)).toBe('active');
		expect(r.todayStatus).toBe('pending');
	});

	it('short sessions add up across the day and across sources', () => {
		const r = computeStreak({
			activities: [
				{ date: START, minutes: 4 }, // push-ups, by hand
				{ date: START, minutes: 6 } // walk, from the Watch
			],
			today: START,
			startDate: START
		});
		expect(r.todayStatus).toBe('active');
		expect(r.current).toBe(1);
	});

	it('ignores zero or negative minutes', () => {
		const r = computeStreak({
			activities: [
				{ date: START, minutes: 15 },
				{ date: START, minutes: -15 }
			],
			today: START,
			startDate: START
		});
		expect(r.todayStatus).toBe('active');
	});
});

describe('the streak', () => {
	it('counts consecutive active days, including today once done', () => {
		const r = computeStreak({
			activities: everyDay(START, '2026-12-20'),
			today: '2026-12-20',
			startDate: START
		});
		expect(r.current).toBe(7);
		expect(r.best).toBe(7);
	});

	it("isn't broken by today until today is over", () => {
		const r = computeStreak({
			activities: everyDay(START, '2026-12-16'),
			today: '2026-12-17',
			startDate: START
		});
		expect(r.todayStatus).toBe('pending');
		expect(r.current).toBe(3);
		expect(r.passesLeftThisWeek).toBe(1); // no pass spent on an unfinished day
	});

	it('starts at zero for someone brand new', () => {
		const r = computeStreak({ activities: [], today: START, startDate: START });
		expect(r.current).toBe(0);
		expect(r.todayStatus).toBe('pending');
		expect(r.neverMissTwice).toBe(false);
	});

	it('ignores sessions before the start date', () => {
		const r = computeStreak({
			activities: on('2026-12-10', '2026-12-11', START),
			today: START,
			startDate: START
		});
		expect(r.current).toBe(1);
	});

	it('remembers the best streak after a reset', () => {
		// Active Mon–Fri week 1, miss Sat+Sun (1 pass covers Sat), then 2 days.
		const r = computeStreak({
			activities: [...everyDay(START, '2026-12-18'), ...on('2026-12-21', '2026-12-22')],
			today: '2026-12-22',
			startDate: START
		});
		expect(r.best).toBe(5);
		expect(r.current).toBe(2);
	});
});

describe('rest-day passes', () => {
	it('a missed day is covered automatically when a pass is left', () => {
		const r = computeStreak({
			activities: on(START, '2026-12-16'),
			today: '2026-12-16',
			startDate: START
		});
		expect(r.days.get('2026-12-15')).toBe('rest');
		expect(r.current).toBe(2); // rest keeps it alive but doesn't add
		expect(r.passesLeftThisWeek).toBe(0);
	});

	it('a pass chosen in advance covers that day', () => {
		const r = computeStreak({
			activities: on(START, '2026-12-16'),
			passDays: ['2026-12-15'],
			today: '2026-12-16',
			startDate: START
		});
		expect(r.days.get('2026-12-15')).toBe('rest');
	});

	it('a pass taken for today shows as rest straight away', () => {
		const r = computeStreak({
			activities: on(START),
			passDays: ['2026-12-15'],
			today: '2026-12-15',
			startDate: START
		});
		expect(r.todayStatus).toBe('rest');
		expect(r.passesLeftThisWeek).toBe(0);
	});

	it('a second missed day in the same week breaks the streak', () => {
		const r = computeStreak({
			activities: on(START, '2026-12-16', '2026-12-18'),
			today: '2026-12-18',
			startDate: START
		});
		expect(r.days.get('2026-12-15')).toBe('rest');
		expect(r.days.get('2026-12-17')).toBe('missed');
		expect(r.current).toBe(1);
	});

	it("unused passes don't roll over to next week", () => {
		// Week 1 perfect (pass unused). Week 2: miss Mon and Tue.
		const r = computeStreak({
			activities: [...everyDay(START, '2026-12-20'), ...on('2026-12-23')],
			passesPerWeek: 1,
			today: '2026-12-23',
			startDate: START
		});
		expect(r.days.get('2026-12-21')).toBe('rest');
		expect(r.days.get('2026-12-22')).toBe('missed');
		expect(r.current).toBe(1);
	});

	it('passes reset each Monday', () => {
		// Miss Sun (week 1, pass) and Mon (week 2, new pass): streak survives.
		const r = computeStreak({
			activities: [...everyDay(START, '2026-12-19'), ...on('2026-12-22')],
			today: '2026-12-22',
			startDate: START
		});
		expect(r.days.get('2026-12-20')).toBe('rest');
		expect(r.days.get('2026-12-21')).toBe('rest');
		expect(r.current).toBe(7);
		expect(r.passesLeftThisWeek).toBe(0);
	});

	it('with 0 passes, any miss breaks the streak', () => {
		const r = computeStreak({
			activities: on(START, '2026-12-16'),
			passesPerWeek: 0,
			today: '2026-12-16',
			startDate: START
		});
		expect(r.days.get('2026-12-15')).toBe('missed');
		expect(r.current).toBe(1);
	});

	it('with 2 passes, two misses in a week are both covered', () => {
		const r = computeStreak({
			activities: on(START, '2026-12-17'),
			passesPerWeek: 2,
			today: '2026-12-17',
			startDate: START
		});
		expect(r.days.get('2026-12-15')).toBe('rest');
		expect(r.days.get('2026-12-16')).toBe('rest');
		expect(r.current).toBe(2);
	});

	it('keeps the pass setting between 0 and 2', () => {
		expect(clampPasses(-1)).toBe(0);
		expect(clampPasses(5)).toBe(2);
		expect(clampPasses(1.7)).toBe(1);
	});
});

describe('never miss twice', () => {
	it('one missed day (no pass) is not the alarm', () => {
		const r = computeStreak({
			activities: on(START),
			passesPerWeek: 0,
			today: '2026-12-16',
			startDate: START
		});
		expect(r.missedInARow).toBe(1);
		expect(r.neverMissTwice).toBe(false);
	});

	it('two missed days in a row triggers it', () => {
		const r = computeStreak({
			activities: on(START),
			passesPerWeek: 0,
			today: '2026-12-17',
			startDate: START
		});
		expect(r.missedInARow).toBe(2);
		expect(r.neverMissTwice).toBe(true);
	});

	it('a rest pass between two misses means no alarm', () => {
		const r = computeStreak({
			activities: on(START),
			passesPerWeek: 1,
			today: '2026-12-17',
			startDate: START
		});
		expect(r.days.get('2026-12-15')).toBe('rest');
		expect(r.missedInARow).toBe(1);
		expect(r.neverMissTwice).toBe(false);
	});

	it('logging today ends the alarm, even after two misses', () => {
		const r = computeStreak({
			activities: on(START, '2026-12-17'),
			passesPerWeek: 0,
			today: '2026-12-17',
			startDate: START
		});
		// Yesterday is still missed, but the run is over once today is active.
		expect(r.todayStatus).toBe('active');
		expect(r.missedInARow).toBe(0);
		expect(r.neverMissTwice).toBe(false);
	});

	it('back-logging yesterday (allowed up to two days) clears it', () => {
		const r = computeStreak({
			activities: on(START, '2026-12-16'),
			passesPerWeek: 0,
			today: '2026-12-17',
			startDate: START
		});
		expect(r.missedInARow).toBe(0);
		expect(r.neverMissTwice).toBe(false);
	});
});

describe('around midnight and across time zones', () => {
	it('a 11:50pm Melbourne workout saves the day it was done on', () => {
		// Kate logs at 23:50 AEDT Tue 15 Dec (12:50 UTC). It counts for Tuesday.
		const date = localDateOf(new Date('2026-12-15T12:50:00Z'), 'Australia/Melbourne');
		const r = computeStreak({
			activities: [...on(START), { date, minutes: 15 }],
			passesPerWeek: 0,
			today: '2026-12-16',
			startDate: START
		});
		expect(r.days.get('2026-12-15')).toBe('active');
		expect(r.current).toBe(2);
	});

	it('the same UTC moment is a different "today" for a friend in Perth', () => {
		const moment = new Date('2026-12-15T13:30:00Z'); // 12:30am Wed Melbourne, 9:30pm Tue Perth
		const activities = on(START, '2026-12-15');
		const kim = computeStreak({
			activities,
			today: localDateOf(moment, 'Australia/Melbourne'),
			startDate: START
		});
		const perth = computeStreak({
			activities,
			today: localDateOf(moment, 'Australia/Perth'),
			startDate: START
		});
		expect(kim.todayStatus).toBe('pending'); // new day, not done yet
		expect(kim.current).toBe(2);
		expect(perth.todayStatus).toBe('active'); // still Tuesday in Perth
		expect(perth.current).toBe(2);
	});

	it('runs through a full 13-week season without drift', () => {
		const end = '2027-03-14';
		const r = computeStreak({ activities: everyDay(START, end), today: end, startDate: START });
		expect(r.current).toBe(91);
		expect(r.days.size).toBe(91);
	});

	it('handles the daylight-saving change in April', () => {
		const from = '2027-03-29';
		const to = addDays(from, 13); // spans Sun 4 Apr 2027
		const r = computeStreak({ activities: everyDay(from, to), today: to, startDate: from });
		expect(r.current).toBe(14);
	});
});

describe('milestones', () => {
	it('fires when the streak crosses 7, 14, 30, 50 or 100', () => {
		expect(milestoneReached(6, 7)).toBe(7);
		expect(milestoneReached(29, 30)).toBe(30);
		expect(milestoneReached(7, 8)).toBe(null);
		expect(milestoneReached(7, 7)).toBe(null);
		expect(milestoneReached(8, 0)).toBe(null);
	});

	it('a back-logged day that jumps the streak past a milestone still counts it', () => {
		expect(milestoneReached(5, 9)).toBe(7);
	});
});

describe('where milestones fell', () => {
	const run = (statuses: string) =>
		milestoneHits(
			[...statuses].map((c, i) => [`2026-12-${String(i + 1).padStart(2, '0')}`, c === 'a' ? 'active' : c === 'p' ? 'pass' : 'missed'] as never)
		);

	it('marks the day the streak reached seven', () => {
		expect(run('aaaaaaa')).toEqual([{ date: '2026-12-07', days: 7 }]);
		expect(run('aaaaaa')).toEqual([]);
	});
	it('a rest pass keeps the streak going but does not count as a day', () => {
		expect(run('aaapaaaa')).toEqual([{ date: '2026-12-08', days: 7 }]);
	});
	it('a missed day starts the count again', () => {
		expect(run('aaaaaamaaaaaaa')).toEqual([{ date: '2026-12-14', days: 7 }]);
	});
	it('finds each milestone in a long run', () => {
		expect(run('a'.repeat(14)).map((h) => h.days)).toEqual([7, 14]);
	});
});

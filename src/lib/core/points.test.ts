import { describe, expect, it } from 'vitest';
import { computeStreak } from './streak';
import { summariseWeek, weeklyResult, type WeeklyTargets, type WholeFoods } from './points';
import { addDays, dateRange, type LocalDate } from './dates';

const WEEK = '2026-12-14';
const SUN = addDays(WEEK, 6);
const days = (n: number) => dateRange(WEEK, addDays(WEEK, n - 1));
const food = (dates: LocalDate[], v: WholeFoods = 'yes') => dates.map((date) => ({ date, wholeFoods: v }));

const kimTargets: WeeklyTargets = { activeDays: 7, cardioSessions: 4, weightsSessions: 0, wholeFoodDays: 5 };
const kateTargets: WeeklyTargets = { activeDays: 5, cardioSessions: 2, weightsSessions: 0, wholeFoodDays: 3 };

describe('points', () => {
	it('1 per active day, 1 per whole-foods day, 3 bonus for hitting every target', () => {
		const s = summariseWeek({
			weekStart: WEEK,
			targets: kimTargets,
			activities: days(7).map((date, i) => ({ date, type: 'walk', minutes: i < 4 ? 40 : 15 })),
			checkIns: food(days(5))
		});
		expect(s.activeDays).toBe(7);
		expect(s.longSessions).toBe(4);
		expect(s.wholeFoodDays).toBe(5);
		expect(s.hitAllTargets).toBe(true);
		expect(s.points).toBe(7 + 5 + 3);
		expect(s.percent).toBe(1);
	});

	it('no bonus when one target is missed', () => {
		const s = summariseWeek({
			weekStart: WEEK,
			targets: kimTargets,
			activities: days(7).map((date) => ({ date, type: 'walk', minutes: 15 })), // no long sessions
			checkIns: food(days(5))
		});
		expect(s.hitAllTargets).toBe(false);
		expect(s.points).toBe(12);
	});

	it('"partly" and "no" whole-food days score nothing; one check-in per day', () => {
		const s = summariseWeek({
			weekStart: WEEK,
			targets: kimTargets,
			activities: [],
			checkIns: [
				...food(days(2), 'partly'),
				...food([addDays(WEEK, 2)], 'no'),
				{ date: addDays(WEEK, 3), wholeFoods: 'no' },
				{ date: addDays(WEEK, 3), wholeFoods: 'yes' } // edited later that day
			]
		});
		expect(s.wholeFoodDays).toBe(1);
	});

	it('only counts things inside this Monday-to-Sunday week', () => {
		const s = summariseWeek({
			weekStart: WEEK,
			targets: kimTargets,
			activities: [
				{ date: addDays(WEEK, -1), type: 'walk', minutes: 60 }, // Sunday before
				{ date: SUN, type: 'walk', minutes: 60 },
				{ date: addDays(SUN, 1), type: 'walk', minutes: 60 } // Monday after
			],
			checkIns: []
		});
		expect(s.activeDays).toBe(1);
		expect(s.longSessions).toBe(1);
	});

	it('several short sessions make an active day but not a long session', () => {
		const s = summariseWeek({
			weekStart: WEEK,
			targets: kimTargets,
			activities: [
				{ date: WEEK, type: 'walk', minutes: 20 },
				{ date: WEEK, type: 'walk', minutes: 20 }
			],
			checkIns: []
		});
		expect(s.activeDays).toBe(1);
		expect(s.longSessions).toBe(0);
	});
});

describe('rest passes and targets', () => {
	it('a rest-pass day counts towards the active-days target but earns no point', () => {
		const activities = days(7)
			.filter((_, i) => i !== 2)
			.map((date) => ({ date, type: 'walk', minutes: 20 }));
		const streak = computeStreak({ activities, today: SUN, startDate: WEEK });
		const s = summariseWeek({
			weekStart: WEEK,
			targets: { activeDays: 7, cardioSessions: 0, weightsSessions: 0, wholeFoodDays: 0 },
			activities,
			checkIns: [],
			dayStatuses: streak.days
		});
		expect(s.activeDays).toBe(6);
		expect(s.restDays).toBe(1);
		expect(s.percent).toBe(1);
		expect(s.points).toBe(6 + 3);
	});
});

describe('percentage of your own targets', () => {
	it('averages progress across the targets set, each capped at 100%', () => {
		const s = summariseWeek({
			weekStart: WEEK,
			targets: { activeDays: 4, cardioSessions: 2, weightsSessions: 0, wholeFoodDays: 0 }, // food target not set
			activities: days(7).map((date) => ({ date, type: 'walk', minutes: 15 })), // 7/4 active, 0/2 long
			checkIns: []
		});
		expect(s.percent).toBeCloseTo(0.5); // (100% + 0%) / 2
	});

	it('no targets set means 0%, not a free win', () => {
		const s = summariseWeek({
			weekStart: WEEK,
			targets: { activeDays: 0, cardioSessions: 0, weightsSessions: 0, wholeFoodDays: 0 },
			activities: days(7).map((date) => ({ date, type: 'walk', minutes: 60 })),
			checkIns: []
		});
		expect(s.percent).toBe(0);
		expect(s.hitAllTargets).toBe(false);
	});
});

describe('the weekly result', () => {
	it('is won on percentage of your own targets, not raw points', () => {
		// Kim moves every day and eats well every day (more points), but sets a
		// long-session target she doesn't touch.
		const kim = summariseWeek({
			weekStart: WEEK,
			targets: { activeDays: 7, cardioSessions: 4, weightsSessions: 0, wholeFoodDays: 7 },
			activities: days(7).map((date) => ({ date, type: 'walk', minutes: 15 })), // 7/7 active, 0/4 long
			checkIns: food(days(7)) // 7/7
		});
		// Kate does less, but gets closer to her own targets.
		const kate = summariseWeek({
			weekStart: WEEK,
			targets: kateTargets,
			activities: days(5).map((date, i) => ({ date, type: 'walk', minutes: i < 2 ? 35 : 15 })), // 5/5, 2/2
			checkIns: food(days(2)) // 2/3
		});
		expect(kim.points).toBe(14);
		expect(kate.points).toBe(7);
		expect(kim.percent).toBeCloseTo(2 / 3);
		expect(kate.percent).toBeCloseTo((1 + 1 + 2 / 3) / 3);
		expect(kim.points).toBeGreaterThan(kate.points);
		const r = weeklyResult([
			{ id: 'kim', summary: kim },
			{ id: 'kate', summary: kate }
		]);
		expect(r.winners).toEqual(['kate']);
		expect(r.tie).toBe(false);
	});

	it('a tie means both win', () => {
		const perfect = summariseWeek({
			weekStart: WEEK,
			targets: kateTargets,
			activities: days(5).map((date) => ({ date, type: 'walk', minutes: 35 })),
			checkIns: food(days(3))
		});
		const r = weeklyResult([
			{ id: 'kim', summary: perfect },
			{ id: 'kate', summary: { ...perfect } }
		]);
		expect(r.winners.sort()).toEqual(['kate', 'kim']);
		expect(r.tie).toBe(true);
	});

	it('treats tiny rounding differences as a tie', () => {
		const base = summariseWeek({
			weekStart: WEEK,
			targets: { activeDays: 3, cardioSessions: 3, weightsSessions: 0, wholeFoodDays: 3 },
			activities: [{ date: WEEK, type: 'walk', minutes: 15 }],
			checkIns: []
		});
		const r = weeklyResult([
			{ id: 'a', summary: base },
			{ id: 'b', summary: { ...base, percent: base.percent + 1e-12 } }
		]);
		expect(r.tie).toBe(true);
	});

	it('works for a bigger group, and for nobody', () => {
		const mk = (p: number) => ({ ...summariseWeek({ weekStart: WEEK, targets: kimTargets, activities: [], checkIns: [] }), percent: p });
		const r = weeklyResult([
			{ id: 'a', summary: mk(0.4) },
			{ id: 'b', summary: mk(0.9) },
			{ id: 'c', summary: mk(0.7) }
		]);
		expect(r.winners).toEqual(['b']);
		expect(r.ranking.map((x) => x.id)).toEqual(['b', 'c', 'a']);
		expect(weeklyResult([]).winners).toEqual([]);
	});
});

describe('cardio and weights goals', () => {
	const targets: WeeklyTargets = { activeDays: 0, cardioSessions: 2, weightsSessions: 2, wholeFoodDays: 0 };
	const act = (day: number, type: string, minutes: number) => ({ date: addDays(WEEK, day), type, minutes });
	it('counts 30 minutes or more of the right kind, each towards its own goal', () => {
		const s = summariseWeek({
			weekStart: WEEK,
			targets,
			activities: [act(0, 'walk', 30), act(1, 'row', 45), act(2, 'weights', 30), act(3, 'bike', 60)],
			checkIns: []
		});
		expect(s.cardioSessions).toBe(3);
		expect(s.weightsSessions).toBe(1);
		// Cardio is capped at its goal; weights is half done.
		expect(s.percent).toBeCloseTo(0.75);
		expect(s.hitAllTargets).toBe(false);
	});
	it('does not count short sessions, yoga or "other" for either', () => {
		const s = summariseWeek({
			weekStart: WEEK,
			targets,
			activities: [act(0, 'run', 29), act(1, 'weights', 20), act(2, 'yoga', 60), act(3, 'other', 60)],
			checkIns: []
		});
		expect(s.cardioSessions).toBe(0);
		expect(s.weightsSessions).toBe(0);
		expect(s.longSessions).toBe(2);
		expect(s.percent).toBe(0);
	});
	it('skips a goal set to zero', () => {
		const s = summariseWeek({
			weekStart: WEEK,
			targets: { ...targets, weightsSessions: 0 },
			activities: [act(0, 'swim', 30), act(1, 'walk', 35)],
			checkIns: []
		});
		expect(s.percent).toBe(1);
		expect(s.hitAllTargets).toBe(true);
	});
});

import { describe, expect, it } from 'vitest';
import { effectiveWeekForChange, targetsFor, type TargetRow } from './targets';

const row = (week_start: string, active_days: number): TargetRow => ({
	week_start,
	active_days,
	cardio_sessions: 2,
	weights_sessions: 2,
	whole_food_days: 4
});

describe('weekly targets over time', () => {
	const rows = [row('2026-12-14', 5), row('2027-01-04', 7)];

	it('nothing set before the first row', () => {
		expect(targetsFor(rows, '2026-12-13')).toBeNull();
	});

	it('a row applies from its Monday until the next row', () => {
		expect(targetsFor(rows, '2026-12-14')?.active_days).toBe(5);
		expect(targetsFor(rows, '2027-01-03')?.active_days).toBe(5); // Sunday before the change
		expect(targetsFor(rows, '2027-01-04')?.active_days).toBe(7);
		expect(targetsFor(rows, '2027-03-14')?.active_days).toBe(7);
	});

	it('mid-week dates use that week\'s Monday', () => {
		expect(targetsFor(rows, '2027-01-07')?.active_days).toBe(7);
	});
});

describe('when a change takes effect', () => {
	it('first-ever targets apply this week', () => {
		expect(effectiveWeekForChange([], '2026-12-16')).toBe('2026-12-14');
	});

	it('later changes wait for next Monday', () => {
		expect(effectiveWeekForChange([row('2026-12-14', 5)], '2026-12-16')).toBe('2026-12-21');
	});

	it('a change made on Sunday still waits for the next day', () => {
		expect(effectiveWeekForChange([row('2026-12-14', 5)], '2026-12-20')).toBe('2026-12-21');
	});
});

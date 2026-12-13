import { describe, expect, it } from 'vitest';
import { COACH_LINES, COACH_LINES_GENTLE, coachLine, type DayStatus } from './coach.ts';

const STATUSES: DayStatus[] = ['waiting', 'started', 'done', 'rest'];
const all = [...Object.values(COACH_LINES).flat(), ...Object.values(COACH_LINES_GENTLE).flat()];

describe("Coach Chet's lines", () => {
	it('has lines for every kind of day, roasting on or off', () => {
		for (const s of STATUSES) {
			expect(COACH_LINES[s].length).toBeGreaterThanOrEqual(4);
			expect(COACH_LINES_GENTLE[s].length).toBeGreaterThanOrEqual(2);
		}
	});
	it('keeps every line short', () => {
		for (const line of all) expect(line.length).toBeLessThanOrEqual(90);
	});
	it('never mentions bodies, food or guilt', () => {
		const banned = /\b(weight|fat|thin|skinny|slim|body|bodies|belly|abs|calorie|diet|eat|ate|food|lazy|guilt|shame|should have|excuse)/i;
		for (const line of all) expect(line).not.toMatch(banned);
	});
	it('gives the same line all day and a different one tomorrow', () => {
		const monday = coachLine({ status: 'waiting', gentle: false, date: '2026-12-14' });
		expect(coachLine({ status: 'waiting', gentle: false, date: '2026-12-14' })).toBe(monday);
		expect(coachLine({ status: 'waiting', gentle: false, date: '2026-12-15' })).not.toBe(monday);
	});
	it('uses the gentle lines when roasting is off', () => {
		for (const s of STATUSES) {
			expect(COACH_LINES_GENTLE[s]).toContain(coachLine({ status: s, gentle: true, date: '2026-12-14' }));
		}
	});
});

describe('milestone lines', async () => {
	const { CELEBRATION_LINES, CELEBRATION_LINES_GENTLE, celebrationLine } = await import('./coach');
	const { MILESTONES } = await import('./core/streak');
	const banned = /\b(weight|fat|thin|skinny|slim|body|bodies|belly|abs|calorie|diet|eat|ate|food|lazy|guilt|shame|should have|excuse|look|shows)/i;

	it('has a line for every milestone, roasting on or off', () => {
		for (const m of MILESTONES) {
			expect(CELEBRATION_LINES[m]).toBeTruthy();
			expect(CELEBRATION_LINES_GENTLE[m]).toBeTruthy();
		}
	});
	it('stays short and clear of bodies, food and guilt', () => {
		for (const line of [...Object.values(CELEBRATION_LINES), ...Object.values(CELEBRATION_LINES_GENTLE)]) {
			expect(line.length).toBeLessThanOrEqual(90);
			expect(line).not.toMatch(banned);
		}
	});
	it('uses the warm-only lines when roasting is off', () => {
		expect(celebrationLine(7, true)).toBe(CELEBRATION_LINES_GENTLE[7]);
		expect(celebrationLine(7, false)).toBe(CELEBRATION_LINES[7]);
	});
});

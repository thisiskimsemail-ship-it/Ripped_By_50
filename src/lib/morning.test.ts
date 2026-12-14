import { describe, expect, it } from 'vitest';
import { checkLine } from '../../supabase/functions/_shared/coach-ai.ts';
import { CHEER, LOW_PLAN, MARTHA_NUDGE, morningCheer, morningPlan, type MorningFacts } from './morning.ts';

const base: MorningFacts = {
	energy: 4,
	daysLeft: 5,
	active: [2, 7],
	cardio: [0, 2],
	weights: [0, 2],
	martha: [0, 3],
	movedToday: false,
	gentle: false,
	date: '2026-12-16'
};

describe('morning plan', () => {
	it('suggests cardio first when it is furthest behind', () => {
		const p = morningPlan(base);
		expect(p).toMatch(/^Two cardio sessions to go and 5 days to do it\./);
	});
	it('suggests weights when cardio is done', () => {
		expect(morningPlan({ ...base, cardio: [2, 2], weights: [1, 2] })).toMatch(/^One weights session to go/);
	});
	it('says "today" on the last day', () => {
		expect(morningPlan({ ...base, daysLeft: 1, weights: [2, 2], cardio: [1, 2] })).toContain('and today to do it');
	});
	it('falls back to active days, then Martha, then all done', () => {
		const trained = { ...base, cardio: [2, 2] as [number, number], weights: [2, 2] as [number, number] };
		expect(morningPlan(trained)).toMatch(/^Cardio and weights are done/);
		expect(morningPlan({ ...trained, active: [7, 7] })).toMatch(/^Every training goal ticked/);
		expect(morningPlan({ ...trained, active: [7, 7], martha: [3, 3] })).toBe('Every goal ticked for the week. Anything today is a bonus.');
	});
	it('goes soft on low energy or a gentle week, with no goal talk', () => {
		for (const f of [{ ...base, energy: 2 }, { ...base, energy: 1 }, { ...base, gentle: true }]) {
			const p = morningPlan(f);
			expect(LOW_PLAN).toContain(p);
			expect(p).not.toMatch(/cardio|weights|Martha/i);
		}
	});
	it('notices a session already done', () => {
		expect(morningPlan({ ...base, movedToday: true })).toMatch(/already in the bank/);
	});
	it('only adds the from-scratch nudge when Martha days are left', () => {
		expect(morningPlan({ ...base, martha: [3, 3] })).not.toMatch(/scratch|Martha/);
	});
});

describe('morning cheer', () => {
	it('matches the energy', () => {
		expect(CHEER.high).toContain(morningCheer({ energy: 5, date: base.date }));
		expect(CHEER.mid).toContain(morningCheer({ energy: 3, date: base.date }));
		expect(CHEER.low).toContain(morningCheer({ energy: 1, date: base.date }));
	});
});

describe('every morning line passes the voice check', () => {
	const lines: string[] = [...CHEER.high, ...CHEER.mid, ...CHEER.low, ...LOW_PLAN, ...MARTHA_NUDGE];
	for (const cardio of [0, 1, 2]) for (const weights of [0, 1, 2]) for (const active of [0, 7]) for (const martha of [0, 3]) for (const daysLeft of [1, 4])
		for (const date of ['2026-12-14', '2026-12-15', '2026-12-16'])
			lines.push(morningPlan({ ...base, cardio: [cardio, 2], weights: [weights, 2], active: [active, 7], martha: [martha, 3], daysLeft, date }));
	it.each([...new Set(lines)])('%s', (line) => {
		expect(checkLine(line, 240)).toBe(line);
		expect(line).not.toMatch(/!.*!/);
	});
});

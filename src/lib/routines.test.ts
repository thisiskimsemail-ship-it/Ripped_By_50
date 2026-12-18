import { describe, expect, it } from 'vitest';
import { breaksVoice } from '../../supabase/functions/_shared/coach-ai.ts';
import { ACTIVITY_TYPES } from './logs.svelte.ts';
import { ROUTINES, routineFor, SAFETY } from './routines.ts';
import { planNeed } from './morning.ts';

describe("Chet's routines", () => {
	it('has about thirty, each with a unique id', () => {
		expect(ROUTINES.length).toBeGreaterThanOrEqual(28);
		expect(new Set(ROUTINES.map((r) => r.id)).size).toBe(ROUTINES.length);
	});
	it('every word passes the voice rules', () => {
		for (const r of ROUTINES) for (const t of [r.name, r.pitch, r.kit, ...r.steps]) expect(breaksVoice(t), t).toBe(false);
		expect(breaksVoice(SAFETY)).toBe(false);
	});
	it('cardio and weights routines are long enough to tick off a session, and log as the right type', () => {
		for (const r of ROUTINES.filter((r) => r.kind !== 'gentle')) expect(r.minutes, r.id).toBeGreaterThanOrEqual(30);
		for (const r of ROUTINES.filter((r) => r.kind === 'cardio')) expect(['walk', 'run', 'swim', 'row']).toContain(r.logAs.toLowerCase());
		for (const r of ROUTINES.filter((r) => r.kind === 'weights')) expect(r.logAs).toBe('Weights');
		for (const r of ROUTINES) expect(ACTIVITY_TYPES as readonly string[]).toContain(r.logAs.toLowerCase());
	});
	it('every one needs only home kit or a pool: no gym', () => {
		for (const r of ROUTINES) expect(`${r.name} ${r.kit} ${r.steps.join(' ')}`, r.id).not.toMatch(/\bgym\b|treadmill|lat pulldown|leg press|\bmachines\b/i);
		expect(ROUTINES.filter((r) => r.kind === 'cardio').length).toBeGreaterThanOrEqual(10);
		expect(ROUTINES.filter((r) => r.kind === 'weights').length).toBeGreaterThanOrEqual(8);
	});
	it('every gentle one keeps the streak (ten minutes or more)', () => {
		for (const r of ROUTINES.filter((r) => r.kind === 'gentle')) expect(r.minutes).toBeGreaterThanOrEqual(10);
	});
	it('suggests what the week needs, and only gentle ones on a low or gentle day', () => {
		for (let d = 0; d < 14; d++) {
			const date = new Date(Date.UTC(2026, 11, 14 + d)).toISOString().slice(0, 10);
			expect(routineFor({ energy: 4, need: 'cardio', gentle: false, date }).kind).toBe('cardio');
			expect(routineFor({ energy: 3, need: 'weights', gentle: false, date }).kind).toBe('weights');
			expect(routineFor({ energy: 2, need: 'cardio', gentle: false, date }).kind).toBe('gentle');
			expect(routineFor({ energy: 5, need: 'weights', gentle: true, date }).kind).toBe('gentle');
			expect(routineFor({ energy: 5, need: 'any', gentle: false, date }).kind).toBe('gentle');
		}
	});
	it('changes from day to day', () => {
		const names = new Set([14, 15, 16].map((d) => routineFor({ energy: 4, need: 'cardio', gentle: false, date: `2026-12-${d}` }).id));
		expect(names.size).toBeGreaterThan(1);
	});
	it('the plan points at what is furthest behind, and at nothing once today is done', () => {
		const base = { energy: 4, daysLeft: 5, active: [1, 5], cardio: [0, 3], weights: [0, 2], martha: [0, 3], movedToday: false, gentle: false, date: '2026-12-15' } as const;
		expect(planNeed({ ...base, active: [1, 5], cardio: [0, 3], weights: [0, 2], martha: [0, 3] })).toBe('cardio');
		expect(planNeed({ ...base, active: [1, 5], cardio: [3, 3], weights: [0, 2], martha: [0, 3] })).toBe('weights');
		expect(planNeed({ ...base, active: [1, 5], cardio: [3, 3], weights: [2, 2], martha: [0, 3], energy: 2 })).toBe('any');
		expect(planNeed({ ...base, active: [1, 5], cardio: [0, 3], weights: [0, 2], martha: [0, 3], movedToday: true })).toBeNull();
	});
});

import { STORY, STORY_FACTS } from '../../supabase/functions/_shared/chet-story.ts';
import { CHET_SYSTEM } from '../../supabase/functions/_shared/coach-ai.ts';
describe("Chet's backstory", () => {
	it('passes the voice rules and reaches AI Chet', () => {
		for (const p of STORY) expect(breaksVoice(`${p.title} ${p.text}`), p.title).toBe(false);
		expect(breaksVoice(STORY_FACTS)).toBe(false);
		expect(CHET_SYSTEM).toContain('Reginald');
	});
	it('never quotes Martha', () => {
		for (const p of STORY) expect(p.text).not.toMatch(/"|martha (says|said)/i);
	});
});

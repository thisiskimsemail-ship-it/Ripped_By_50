import { describe, expect, it } from 'vitest';
import { breaksVoice } from '../../supabase/functions/_shared/coach-ai.ts';
import { buildWeeklyEmail, EMAIL_LINES, goalLines, weekNumbers, type PersonWeek } from '../../supabase/functions/_shared/weekly-email.ts';

const MON = '2026-12-14';
const T = { activeDays: 5, cardio: 2, weights: 2, martha: 4 };
const kim: PersonWeek = {
	id: 'kim',
	name: 'Kim Bob',
	targets: T,
	next: T,
	activities: [
		{ date: '2026-12-14', minutes: 40, type: 'walk' },
		{ date: '2026-12-15', minutes: 35, type: 'weights' },
		{ date: '2026-12-16', minutes: 100, type: 'walk' },
		{ date: '2026-12-17', minutes: 9, type: 'yoga' },
		{ date: '2026-12-21', minutes: 60, type: 'run' } // next week: not counted
	],
	restDays: ['2026-12-18'],
	marthaDays: ['2026-12-14', '2026-12-15', '2026-12-15'],
	gentle: false
};
const kate: PersonWeek = { ...kim, id: 'kate', name: 'KatiePops', activities: [{ date: '2026-12-14', minutes: 20, type: 'run' }], restDays: [], marthaDays: [] };

describe('weekly email: counting', () => {
	it('counts the week the same way the app does', () => {
		const n = weekNumbers(kim, MON);
		expect(n.activeDays).toBe(3); // 9 minutes of yoga is not an active day
		expect(n.restDays).toBe(1);
		expect(n.cardio).toBe(2);
		expect(n.weights).toBe(1);
		expect(n.martha).toBe(2); // the same day twice counts once
		expect(n.minutes).toBe(184);
		expect(n.longest).toEqual({ minutes: 100, type: 'walk' });
		expect(n.percent).toBeCloseTo((4 / 5 + 1 + 0.5 + 0.5) / 4);
	});
	it('suggests the next step towards each target', () => {
		const goals = goalLines(weekNumbers(kim, MON), T, false);
		expect(goals.map((g) => g.label)).toEqual(['Active days', 'Cardio', 'Weights', 'Martha days']);
		expect(goals[1].note).toContain('Same again');
		expect(goals[2].note).toContain('Next step: 2');
	});
	it('a tough week gets no targets to chase', () => {
		const goals = goalLines(weekNumbers(kim, MON), T, true);
		expect(goals).toHaveLength(1);
		expect(goals[0].goal).toBe('Ten minutes a day');
	});
});

describe('weekly email: the email', () => {
	const mail = buildWeeklyEmail({ to: 'kim', people: [kim, kate], weekStart: MON, week: 1, appUrl: 'https://example.test' });
	it('names the week, both people and the links', () => {
		expect(mail.subject).toBe('Week 1 wrap-up from Coach Chet');
		expect(mail.html).toContain('KatiePops');
		expect(mail.html).toContain('https://example.test/recap');
		expect(mail.html).toContain('/routines#');
		expect(mail.html).toContain('/kitchen#');
		expect(mail.text).toContain('NEXT WEEK');
	});
	it('the person with the best week takes it, and nobody is called the loser', () => {
		expect(mail.html).toContain('You took the week');
		for (const t of [mail.html, mail.text]) expect(t).not.toMatch(/\blos(e|er|t)\b|last place/i);
	});
	it('a tie means everyone wins', () => {
		const tie = buildWeeklyEmail({ to: 'kim', people: [kim, { ...kim, id: 'kate', name: 'KatiePops' }], weekStart: MON, week: 1, appUrl: 'x' });
		expect(tie.html).toContain('Everybody wins');
	});
	it('never mentions weight or bodies, and escapes names', () => {
		const odd = buildWeeklyEmail({ to: 'kim', people: [kim, { ...kate, name: '<b>Kate</b>' }], weekStart: MON, week: 1, appUrl: 'x' });
		expect(odd.html).not.toContain('<b>Kate</b>');
		expect(mail.text).not.toMatch(/\b(kg|kilos?|weigh|weight|calories?|diet)\b/i);
	});
	it('a test says so', () => {
		const t = buildWeeklyEmail({ to: 'kim', people: [kim], weekStart: MON, week: null, appUrl: 'x', test: true });
		expect(t.subject).toBe('Test: Your weekly wrap-up from Coach Chet');
	});
	it("Chet's lines pass the voice check", () => {
		for (const line of EMAIL_LINES) expect(breaksVoice(line), line).toBe(false);
	});
});

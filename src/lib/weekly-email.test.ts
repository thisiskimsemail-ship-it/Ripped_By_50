import { describe, expect, it } from 'vitest';
import { breaksVoice } from '../../supabase/functions/_shared/coach-ai.ts';
import { buildWeeklyEmail, goalLines, personNote, SIGN_OFF, weekNumbers, type PersonWeek } from '../../supabase/functions/_shared/weekly-email.ts';
import { LETTERS, letterFor } from '../../supabase/functions/_shared/chet-letters.ts';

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
		expect(goals[1].note).toBe('2 this week. Same again.');
		expect(goals[2].note).toBe('1 this week. Next step: 2.');
	});
	it('a tough week gets no targets to chase', () => {
		const goals = goalLines(weekNumbers(kim, MON), T, true);
		expect(goals).toHaveLength(1);
		expect(goals[0].goal).toBe('Ten minutes a day');
	});
});

describe("weekly email: Chet's Sunday letter", () => {
	const base = { people: [kim, kate], weekStart: MON, week: 1, seasonEnd: '2027-03-14', photos: [], appUrl: 'https://example.test' };
	const mail = buildWeeklyEmail(base);
	it('is one letter to everyone, with the week, days to go and the links', () => {
		expect(mail.subject).toBe("Week 1: The hardest bit is done · Chet's Sunday letter");
		expect(mail.html).toContain('Dear Kim Bob and KatiePops,');
		expect(mail.html).toContain('84 days to go');
		expect(mail.html).toContain('https://example.test/recap');
		expect(mail.html).toContain('/routines#');
		expect(mail.html).toContain('/kitchen#');
		expect(mail.text).toContain("THIS WEEK'S PRACTICE");
		expect(mail.html).not.toMatch(/\bYou took the week/);
	});
	it('the best week takes it, a tie means everyone wins, and nobody is called the loser', () => {
		expect(mail.html).toContain('Kim Bob took the week');
		const tie = buildWeeklyEmail({ ...base, people: [kim, { ...kim, id: 'kate', name: 'KatiePops' }] });
		expect(tie.html).toContain('Everybody wins');
		for (const t of [mail.html, mail.text]) expect(t).not.toMatch(/\b(loser|last place)\b/i);
	});
	it('shows up to two photos, with who posted them', () => {
		const withPhotos = buildWeeklyEmail({ ...base, photos: [{ url: 'https://x.test/a.jpg', by: 'KatiePops', caption: 'Walk, 60 min' }, { url: 'https://x.test/b.jpg', by: 'Kim Bob', caption: 'Check-in' }] });
		expect(withPhotos.html).toContain('Highlights of the week');
		expect(withPhotos.html).toContain('https://x.test/a.jpg');
		expect(withPhotos.html).toContain('KatiePops · Walk, 60 min');
		expect(mail.html).not.toContain('Highlights of the week');
	});
	it('a gentle week is never explained to the others, and has nothing to chase', () => {
		const soft = buildWeeklyEmail({ ...base, people: [{ ...kim, gentle: true }, kate] });
		expect(soft.text).not.toMatch(/tough week|roast/i);
		expect(soft.text).toContain('Ten minutes a day is the whole plan');
	});
	it('never mentions weight or bodies, and escapes names', () => {
		const odd = buildWeeklyEmail({ ...base, people: [kim, { ...kate, name: '<b>Kate</b>' }] });
		expect(odd.html).not.toContain('<b>Kate</b>');
		expect(mail.text).not.toMatch(/\b(kg|kilos?|weigh|weight|calories?|diet)\b/i);
	});
	it('a test says so', () => {
		expect(buildWeeklyEmail({ ...base, test: true }).subject.startsWith('Test: ')).toBe(true);
	});
});

describe("Chet's Sunday letters", () => {
	it('there is one for each of the 13 weeks, and after the season the last one stays', () => {
		expect(LETTERS).toHaveLength(13);
		expect(letterFor(1).title).toBe('The hardest bit is done');
		expect(letterFor(2).title).toBe('The in-between days');
		expect(letterFor(20)).toBe(LETTERS[12]);
		expect(letterFor(null)).toBe(LETTERS[0]);
	});
	it('every paragraph, practice and note passes the voice check', () => {
		for (const l of LETTERS) for (const t of [l.title, l.practice, ...l.paragraphs]) expect(breaksVoice(t), t).toBe(false);
		const w = weekNumbers(kim, MON);
		for (const g of [true, false]) expect(breaksVoice(personNote('Kim', w, g))).toBe(false);
		expect(breaksVoice(personNote('Kim', weekNumbers({ ...kim, activities: [] }, MON), false))).toBe(false);
		expect(breaksVoice(SIGN_OFF)).toBe(false);
	});
	it('never names a celebrity or quotes anyone but the real Martha list', () => {
		for (const l of LETTERS) for (const t of l.paragraphs) expect(t).not.toMatch(/Stewart|once said/);
	});
});

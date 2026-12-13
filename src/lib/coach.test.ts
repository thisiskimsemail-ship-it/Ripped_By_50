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

describe('where the week stands', async () => {
	const { standingLine } = await import('./coach');
	const line = (mine: number, kate: number, daysLeft = 4, gentle = false) =>
		standingLine({ mine, friends: [{ name: 'Kate', percent: kate }], daysLeft, gentle });

	it('says nothing when you are on your own', () => {
		expect(standingLine({ mine: 0.5, friends: [], daysLeft: 3, gentle: false })).toBeNull();
	});
	it('opens the week without picking a leader', () => {
		expect(line(0, 0, 6)).toBe('The week is wide open. First to move sets the pace. 6 days left.');
	});
	it('calls a tie a tie', () => {
		expect(line(0.5, 0.5)).toBe("Dead level. I can't split you. 4 days left.");
		// 33.3% and 33.4% both show as 33: still level.
		expect(line(0.333, 0.334)).toContain('Dead level');
	});
	it('says who is ahead, and by how much', () => {
		expect(line(0.5, 0.45)).toBe("You're ahead by a nose. 4 days left.");
		expect(line(0.8, 0.4)).toBe("You're setting the pace this week. 4 days left.");
		expect(line(0.4, 0.45)).toBe("Kate is ahead by a nose. 4 days left.");
		expect(line(0.2, 0.9, 1)).toBe("Kate is setting the pace this week. 1 day left.");
	});
	it('knows when it is the last day', () => {
		expect(line(0.5, 0.5, 0)).toBe("Dead level. I can't split you. Last day.");
	});
	it('celebrates everyone hitting every target', () => {
		expect(line(1, 1)).toBe('Both of you, every target. I have nothing to add. Proud.');
	});
	it('never compares when roasting is off', () => {
		expect(line(0.2, 0.9, 3, true)).toBe('Good week so far. 3 days left.');
		expect(line(0, 0, 6, true)).toBe('A fresh week. Start whenever you like. 6 days left.');
	});
	it('with several friends, names the one out in front', () => {
		const text = standingLine({ mine: 0.3, friends: [{ name: 'Kate', percent: 0.5 }, { name: 'Jo', percent: 0.9 }], daysLeft: 2, gentle: false });
		expect(text).toBe("Jo is setting the pace this week. 2 days left.");
	});
});

describe('the Sunday recap', async () => {
	const { recapHeadline, recapLine, nameList } = await import('./coach');
	const two = (mine: number, kate: number) => [
		{ name: 'Kim', percent: mine, me: true },
		{ name: 'Kate', percent: kate, me: false }
	];

	it('lists names the way people say them', () => {
		expect(nameList(['Kim'])).toBe('Kim');
		expect(nameList(['Kim', 'Kate'])).toBe('Kim and Kate');
		expect(nameList(['Kim', 'Kate', 'Jo'])).toBe('Kim, Kate and Jo');
	});
	it('names whoever took the week', () => {
		expect(recapHeadline(two(0.8, 0.6))).toBe('You take the week');
		expect(recapHeadline(two(0.5, 0.9))).toBe('Kate takes the week');
	});
	it('a tie means everyone tied wins', () => {
		expect(recapHeadline(two(0.75, 0.75))).toBe('A dead heat');
		expect(recapLine(two(0.75, 0.75), false)).toContain('You all take the week');
		const three = [...two(0.9, 0.9), { name: 'Jo', percent: 0.4, me: false }];
		expect(recapHeadline(three)).toBe('You and Kate share the week');
	});
	it('a week where nobody moved has no winner and no telling-off', () => {
		expect(recapHeadline(two(0, 0))).toBe('A quiet week');
		expect(recapLine(two(0, 0), false)).toBe('A quiet week. They happen. Monday is a clean board.');
	});
	it('never calls anyone the loser', () => {
		const lines = [recapLine(two(0.2, 0.9), false), recapLine(two(0.9, 0.2), false), recapLine(two(0, 0.5), false)];
		for (const line of lines) expect(line).not.toMatch(/\b(lose|loser|lost|beat|beaten|behind|worse|fail)/i);
		expect(recapLine(two(0.2, 0.9), false)).toBe('Kate took this one. Monday is a clean board, and I like your chances.');
	});
	it('celebrates everyone hitting everything', () => {
		expect(recapLine(two(1, 1), false)).toContain('Every target, everyone');
	});
	it('says nothing about winning when roasting is off', () => {
		expect(recapLine(two(0.9, 0.2), true)).toBe("Week done. You showed up, and that's the part that counts.");
		expect(recapLine(two(0, 0.9), true)).toBe('A quiet one for you. That is allowed. Monday is a clean board.');
	});
	it('on your own there is no contest, just your week', () => {
		const solo = [{ name: 'Kim', percent: 0.6, me: true }];
		expect(recapHeadline(solo)).toBe('Your week');
		expect(recapLine(solo, false)).toBe("Week done. You showed up, and that's the part that counts.");
	});
});

describe('special days', async () => {
	const { coachLine, OCCASION_LINES, OCCASION_LOGGED } = await import('./coach');
	const { occasionOn } = await import('../../supabase/functions/_shared/rules.ts');

	it('knows Christmas Day and New Year\'s Day, and nothing else', () => {
		expect(occasionOn('2026-12-25')).toBe('christmas');
		expect(occasionOn('2027-01-01')).toBe('new-year');
		expect(occasionOn('2026-12-24')).toBeNull();
		expect(occasionOn('2026-12-26')).toBeNull();
		expect(occasionOn('2026-12-31')).toBeNull();
	});
	it('Chet has a Christmas line for every kind of day, the same at any roast level', () => {
		for (const status of ['waiting', 'started', 'done', 'rest'] as const) {
			const line = coachLine({ status, gentle: false, date: '2026-12-25' });
			expect(line).toBe(OCCASION_LINES.christmas[status]);
			expect(coachLine({ status, gentle: true, date: '2026-12-25' })).toBe(line);
		}
		expect(coachLine({ status: 'done', gentle: false, date: '2027-01-01' })).toContain('Happy New Year');
		expect(coachLine({ status: 'done', gentle: false, date: '2026-12-26' })).not.toContain('Christmas');
	});
	it('special-day lines never mention food, bodies or guilt', () => {
		const all = [...Object.values(OCCASION_LINES).flatMap((o) => Object.values(o)), ...Object.values(OCCASION_LOGGED)];
		for (const line of all) {
			expect(line).not.toMatch(/\b(eat|ate|food|lunch|dinner|pudding|feast|calorie|burn|earn|work off|weight|should|must|excuse)/i);
		}
	});
});

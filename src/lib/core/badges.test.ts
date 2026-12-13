import { describe, expect, it } from 'vitest';
import { BADGES, badgeChatLine, BADGE_UNLOCK_GENTLE, BADGE_UNLOCK_LINES, countText } from '../../../supabase/functions/_shared/badges.ts';
import { checkLine } from '../../../supabase/functions/_shared/coach-ai.ts';
import { badgeCounts, badgeStates, comebacks, levelFor, newUnlocks, seenFrom, type BadgeInput, type BadgeSession } from './badges.ts';

const session = (date: string, extra: Partial<BadgeSession> = {}): BadgeSession => ({ date, minutes: 20, type: 'walk', hour: 12, ...extra });
const input = (extra: Partial<BadgeInput> = {}): BadgeInput => ({ bestStreak: 0, sessions: [], fullWeeks: 0, marthaDays: 0, cheers: 0, hasDog: false, ...extra });
const state = (states: ReturnType<typeof badgeStates>, id: string) => states.find((s) => s.def.id === id)!;

describe('badges', () => {
	it('every badge has three rising levels and its own name', () => {
		for (const b of BADGES) expect(b.levels[0] < b.levels[1] && b.levels[1] < b.levels[2], b.id).toBe(true);
		expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
		expect(new Set(BADGES.map((b) => b.name)).size).toBe(BADGES.length);
	});

	it('nothing logged means nothing earned, and no errors', () => {
		const states = badgeStates(input());
		expect(states.every((s) => s.level === 0 && s.count === 0 && s.progress === 0)).toBe(true);
		expect(states.some((s) => s.def.id === 'best-friend')).toBe(false); // no dog on file
	});

	it('a level is reached exactly on its number', () => {
		const regular = BADGES.find((b) => b.id === 'regular')!;
		expect(levelFor(regular, 9)).toBe(0);
		expect(levelFor(regular, 10)).toBe(1);
		expect(levelFor(regular, 49)).toBe(1);
		expect(levelFor(regular, 50)).toBe(2);
		expect(levelFor(regular, 150)).toBe(3);
		expect(levelFor(regular, 9999)).toBe(3);
	});

	it('shows progress from the last level to the next one', () => {
		const sessions = Array.from({ length: 30 }, (_, i) => session(`2026-12-${String((i % 28) + 1).padStart(2, '0')}`));
		const regular = state(badgeStates(input({ sessions })), 'regular');
		expect(regular).toMatchObject({ count: 30, level: 1, next: 50, progress: 0.5 });
		const top = state(badgeStates(input({ bestStreak: 120 })), 'streak');
		expect(top).toMatchObject({ level: 3, next: null, progress: 1 });
	});

	it('counts each thing from the right sessions', () => {
		const sessions = [
			session('2026-12-01', { minutes: 30, type: 'run', hour: 6 }),
			session('2026-12-02', { minutes: 29, type: 'walk', hour: 7 }),
			session('2026-12-02', { minutes: 45, type: 'walk', hour: null }),
			session('2026-12-03', { minutes: 10, type: 'yoga', hour: 5 })
		];
		const c = badgeCounts(input({ sessions, bestStreak: 3, fullWeeks: 2, marthaDays: 4, cheers: 9, hasDog: true }));
		expect(c).toEqual({ streak: 3, regular: 4, 'long-haul': 2, 'clean-sweep': 2, martha: 4, 'cheer-squad': 9, comeback: 0, 'mixed-bag': 3, 'early-bird': 2, 'best-friend': 2 });
		// A session sent later by the watch has no hour, so it is never an early one.
		expect(badgeCounts(input({ sessions: [session('2026-12-01', { hour: null })] }))['early-bird']).toBe(0);
		// Walks only count towards Best Friend with a dog on file.
		expect(badgeCounts(input({ sessions }))['best-friend']).toBe(0);
	});

	it('a comeback is the first session after three or more empty days', () => {
		expect(comebacks([])).toBe(0);
		expect(comebacks(['2026-12-01'])).toBe(0); // a first ever session isn't a comeback
		expect(comebacks(['2026-12-01', '2026-12-04'])).toBe(0); // two days off
		expect(comebacks(['2026-12-01', '2026-12-05'])).toBe(1); // three days off
		expect(comebacks(['2026-12-05', '2026-12-01', '2026-12-05', '2026-12-06'])).toBe(1); // order and repeats don't matter
		expect(comebacks(['2026-12-01', '2026-12-05', '2026-12-20', '2027-01-03'])).toBe(3); // across the new year
	});

	it('only celebrates levels this phone has not seen', () => {
		const before = badgeStates(input({ bestStreak: 6, cheers: 10 }));
		const after = badgeStates(input({ bestStreak: 30, cheers: 12, marthaDays: 5 }));
		// The first look never celebrates: what is already earned just sits on the shelf.
		expect(newUnlocks(null, after)).toEqual([]);
		expect(newUnlocks(seenFrom(before), before)).toEqual([]);
		expect(newUnlocks(seenFrom(before), after)).toEqual([
			{ id: 'streak', level: 2 },
			{ id: 'martha', level: 1 }
		]);
		// A level that goes back down (a deleted session) is not news, and neither is earning it again later.
		expect(newUnlocks(seenFrom(after), before)).toEqual([]);
	});

	it("Chet's badge lines pass the same checks as everything else he says", () => {
		for (const def of BADGES) {
			for (const level of [1, 2, 3]) {
				const count = countText(def, def.levels[level - 1]);
				for (const line of BADGE_UNLOCK_LINES) {
					const text = line({ name: def.name, count, top: level === 3 });
					expect(checkLine(text, 200), text).toBe(text);
				}
				const gentle = BADGE_UNLOCK_GENTLE({ name: def.name, count });
				expect(checkLine(gentle, 200), gentle).toBe(gentle);
				for (const n of [0, 1, 2]) {
					const chat = badgeChatLine({ who: 'Kim', id: def.id, level }, n)!;
					expect(checkLine(chat, 200), chat).toBe(chat);
				}
			}
		}
		expect(countText(BADGES[0], 1)).toBe('1 day in a row');
		expect(badgeChatLine({ who: 'Kim', id: 'streak', level: 4 }, 0)).toBeNull();
		expect(badgeChatLine({ who: 'Kim', id: 'nope' as never, level: 1 }, 0)).toBeNull();
	});
});

// Badges (Kim's decision, 13 Dec 2026).
//
// Every badge is about showing up. Most have three levels, each with a
// number to reach, so there is always a next one to chase. Quest badges are
// earned once, by the whole group, when a side quest is finished.
//
// Rules (docs/VOICE.md still applies to every word):
// - Never about bodies, weight or what anyone ate.
// - Never compares fitness: no badge for total minutes, speed or distance,
//   and no ranking of who has more badges.
// - No penalty and no comment for a badge that isn't earned.
//
// This file holds the list and the wording. It is shared by the app and by
// the function that lets Coach Chet mention a new badge in the group chat.
// Counting progress from the logs lives in the app (src/lib/core/badges.ts).

export type BadgeId = 'streak' | 'regular' | 'long-haul' | 'clean-sweep' | 'martha' | 'cheer-squad' | 'comeback' | 'mixed-bag' | 'early-bird' | 'best-friend';

export interface BadgeDef {
	id: BadgeId;
	name: string;
	/** What is counted, for one and for many: "1 session", "12 sessions". */
	unit: [string, string];
	/** The count needed for levels 1, 2 and 3. */
	levels: readonly [number, number, number];
	/** One line on how it is earned. */
	how: string;
	/** Only shown to people with a dog on file. */
	dogOnly?: boolean;
}

/** In the order they sit on the shelf. */
export const BADGES: readonly BadgeDef[] = [
	{ id: 'streak', name: 'Streak', unit: ['day in a row', 'days in a row'], levels: [7, 30, 100], how: 'Your longest run of days in a row.' },
	{ id: 'regular', name: 'Regular', unit: ['session', 'sessions'], levels: [10, 50, 150], how: 'Every session you log counts.' },
	{ id: 'long-haul', name: 'Long Haul', unit: ['long session', 'long sessions'], levels: [5, 20, 50], how: 'Sessions of 30 minutes or more.' },
	{ id: 'clean-sweep', name: 'Clean Sweep', unit: ['full week', 'full weeks'], levels: [1, 4, 10], how: 'Weeks where you hit every one of your own targets.' },
	{ id: 'martha', name: 'Martha', unit: ['Martha day', 'Martha days'], levels: [5, 20, 50], how: 'Days made from scratch.' },
	{ id: 'cheer-squad', name: 'Cheer Squad', unit: ['cheer', 'cheers'], levels: [10, 50, 150], how: 'Reactions and comments you give.' },
	{ id: 'comeback', name: 'Comeback', unit: ['comeback', 'comebacks'], levels: [1, 3, 5], how: 'Starting again after three or more days away.' },
	{ id: 'mixed-bag', name: 'Mixed Bag', unit: ['kind of session', 'kinds of session'], levels: [3, 5, 7], how: 'Different kinds of session you have tried.' },
	{ id: 'early-bird', name: 'Early Bird', unit: ['early session', 'early sessions'], levels: [1, 10, 30], how: 'Sessions logged before 7am.' },
	{ id: 'best-friend', name: 'Best Friend', unit: ['walk', 'walks'], levels: [5, 25, 75], how: 'Walks. The dog is keeping count.', dogOnly: true }
];

export const BADGE_IDS = BADGES.map((b) => b.id);
export const badgeDef = (id: string) => BADGES.find((b) => b.id === id) ?? null;
/** What the three levels are called. Cyan, then pink, then yellow. */
export const LEVEL_NAMES = ['', 'Level 1', 'Level 2', 'Level 3'] as const;

export const countText = (def: BadgeDef, n: number) => `${n} ${n === 1 ? def.unit[0] : def.unit[1]}`;

/** Coach Chet on the unlock screen. Effort only. */
export const BADGE_UNLOCK_LINES: readonly ((b: { name: string; count: string; top: boolean }) => string)[] = [
	(b) => (b.top ? `${b.name}, top level. ${b.count}. That is as high as it goes, and it is all yours.` : `${b.name}. ${b.count}. That one is yours. So proud. 🏆`),
	(b) => (b.top ? `Top level ${b.name}. ${b.count}. Outstanding. Truly. 🦄` : `${b.count}. That is the ${b.name} badge, and it is yours. Huge. 🪩`),
	(b) => (b.top ? `${b.count}. There is no higher ${b.name} badge than this one. Look at what you have built.` : `Look at that. ${b.name}. ${b.count}. On the shelf it goes. ✨`)
];
/** In a tough week, with roast Off, or on a special day. */
export const BADGE_UNLOCK_GENTLE = (b: { name: string; count: string }) => `${b.name}. ${b.count}. Quietly very proud of you.`;

/** Coach Chet telling the group chat. Once per badge level, ever. */
export function badgeChatLine(o: { who: string; id: BadgeId; level: number }, n: number): string | null {
	const def = badgeDef(o.id);
	if (!def || o.level < 1 || o.level > 3) return null;
	const count = countText(def, def.levels[o.level - 1]);
	const lines = [
		`New badge for ${o.who}: ${def.name}, ${LEVEL_NAMES[o.level].toLowerCase()}. ${count}. Outstanding.`,
		`${o.who} just picked up ${def.name}, ${LEVEL_NAMES[o.level].toLowerCase()}. ${count}. Give it up.`,
		`${def.name}, ${LEVEL_NAMES[o.level].toLowerCase()}, goes to ${o.who}. ${count}. So proud.`
	];
	return lines[Math.abs(n) % lines.length];
}

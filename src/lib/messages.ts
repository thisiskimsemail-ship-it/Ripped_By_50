// App lines for logging, rest days and check-ins. All follow docs/VOICE.md:
// a hype coach who cheers the effort; nothing about bodies, weight or food;
// no guilt. Gentle lines only when roasting is off or it's a tough week.

import type { WholeFoods } from './logs.svelte.ts';

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

const LOGGED = [
	"Logged. That's how it's done.",
	"Done. You showed up. That's the whole game.",
	"That's the stuff. Small days like this are the whole game.",
	'In the book. Proud of you.',
	'Another one on the board. Lovely work.',
	"Logged. That's today sorted.",
	'Session in. You said you would, and you did.',
	'Big tick. Bring that again tomorrow.'
] as const;

const MINIMUM = [
	'Ten minutes counts. Ten minutes always counts. Streak safe.',
	"Short one today. Still in the book. That's how habits get built.",
	'Minimum met. Maximum respect.'
] as const;

const COMEBACK = ["Welcome back. The streak resets. You don't.", "Back on the board. That's the hardest one done."] as const;

const STREAK = [
	(n: number) => `Day ${n}. You keep showing up.`,
	(n: number) => `Day ${n}. Keep it rolling.`,
	(n: number) => `${n} days straight. That's consistency.`
] as const;

export const MILESTONE_LINES: Record<number, string> = {
	7: 'Seven days straight. A full week of showing up.',
	14: 'Two weeks. This is a habit now.',
	30: "30 days. That's not a streak any more. That's a way of life.",
	50: 'Fifty days. Day after day after day. Outstanding.',
	100: '100 days. One hundred. Take a bow.'
};

// Martha days: mostly real food, made from scratch. Celebrated, never judged.
const MARTHA_LINES = [
	'Martha day. From scratch, from you. Ticked.',
	'Made from scratch. Love that effort.',
	'Martha day logged. Nicely done.',
	'Martha day. That takes effort, and you made it.',
	'From scratch today. Big tick.',
	'Martha day in the book. Lovely work.',
	'Ticked. Homemade is a love language.',
	'Another Martha day. You keep showing up for yourself.'
] as const;

const HALF_MARTHA_LINES = [
	'Half Martha. Still counts.',
	'Half from scratch, all in. Ticked.',
	"Half Martha. The other half was a busy day, and that's allowed."
] as const;

export const REST_LINES = ['Rest day. Streak safe. Smart call.', 'Rest day. Part of the plan. Well played.'] as const;

// After a walk, for anyone who has told Chet their dog's name. The dog is
// only ever pleased: never waiting, never let down.
const DOG_WALK = [
	(dog: string) => `Walk done. ${dog} is proud of you. So am I.`,
	(dog: string) => `Walk logged. Good work, you and ${dog} both.`,
	(dog: string) => `That's a walk in the book. Team ${dog} delivers again.`,
	(dog: string) => `Walk done. Best part of ${dog}'s day, and a tick for yours.`
] as const;

/** The line shown after logging a session. `dog` is only passed for a walk. */
export function loggedLine(opts: { minutes: number; streak: number; comeback: boolean; dog?: string | null }): string {
	if (MILESTONE_LINES[opts.streak]) return MILESTONE_LINES[opts.streak];
	if (opts.dog && !opts.comeback && Math.random() < 0.6) return pick(DOG_WALK)(opts.dog);
	if (opts.comeback) return pick(COMEBACK);
	if (opts.minutes < 16) return pick(MINIMUM);
	if (opts.streak >= 3 && Math.random() < 0.5) return pick(STREAK)(opts.streak);
	return pick(LOGGED);
}

/** The line shown after a check-in. Never a comment on what someone ate. */
export function checkInLine(energy: number | null, wholeFoods: WholeFoods | null): string {
	if (wholeFoods === 'yes') return pick(MARTHA_LINES);
	if (wholeFoods === 'partly') return pick(HALF_MARTHA_LINES);
	if (energy !== null && energy >= 4) return `Energy ${energy} out of 5. Bottle it.`;
	if (energy !== null && energy <= 2) return 'Low energy day. A gentle walk counts. So does an early night.';
	return 'Checked in. Good on you.';
}

// Fit checks: about the outfit and the confidence. Never the body.
export const FIT_LINES = [
	'Fit check in. Great outfit.',
	'On the wall. That outfit means business.',
	'Fit check posted. Dressed and ready. Love it.',
	'New fit on the wall. Strong choice.',
	'Posted. That outfit earned its spot.',
	'Fit check up. Outfit: ready to go.',
	'On the wall it goes. Strong outfit energy.',
	'Fit check up. Confidence, sorted.'
] as const;

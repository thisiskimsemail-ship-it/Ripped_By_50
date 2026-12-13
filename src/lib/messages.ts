// App lines for logging, rest days and check-ins. All follow docs/VOICE.md:
// the joke is on the situation, never the person; nothing about bodies, weight
// or food; no guilt. Gentle lines only when roasting is off or it's a tough week.

import type { WholeFoods } from './logs.svelte.ts';

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

const LOGGED = [
	'Logged. Your future self just sent a thank-you card.',
	'Done. The couch has been informed.',
	"That's the stuff. Small days like this are the whole game.",
	'In the book. Nicely done.',
	'Filed. The streak thanks you for your service.',
	"Logged. That's today sorted.",
	'Another one on the board. Lovely work.',
	'Session received. Paperwork complete.'
] as const;

const MINIMUM = [
	'Ten minutes counts. Ten minutes always counts. Streak safe.',
	"Short one today. Still in the book. That's how habits are built.",
	'Minimum met. Maximum respect.'
] as const;

const COMEBACK = ["Welcome back. The streak resets. You don't.", "Back on the board. That's the hardest one done."] as const;

const STREAK = [
	(n: number) => `Day ${n}. At this point the streak is just showing off.`,
	(n: number) => `Day ${n}. Keep it rolling.`,
	(n: number) => `${n} days straight. The habit is getting comfortable.`
] as const;

export const MILESTONE_LINES: Record<number, string> = {
	7: 'Seven days straight. A week ago this was just an idea.',
	14: 'Two weeks. The habit is starting to recognise you.',
	30: "30 days. That's not a streak any more. That's who you are.",
	50: 'Fifty days. Somewhere, a couch is filing a missing person report.',
	100: "100 days. We've run out of jokes. Genuinely proud of you."
};

// Martha days: mostly real food, made from scratch. Celebrated, never judged.
const MARTHA_LINES = [
	'Martha day. From scratch, from you. Ticked.',
	'Made from scratch. The jar of sauce has been made redundant.',
	'Martha day logged. The wooden spoon is proud.',
	'Real food, real day. Martha would plate it nicely.',
	'From scratch. The packet aisle sends its regards.',
	'Martha day. Somewhere a chopping board is fulfilled.',
	'Ticked. Homemade is a love language.',
	'Martha day in the book. Lovely work.'
] as const;

const HALF_MARTHA_LINES = [
	'Half Martha. Still counts as cooking in our book.',
	'Half from scratch, all in. Ticked.',
	"Half Martha. The other half was a busy day, and that's allowed."
] as const;

export const REST_LINES = ['Rest pass used. Streak safe. Muscles grateful.', 'Rest day. Earned, not skipped.'] as const;

/** The line shown after logging a session. */
export function loggedLine(opts: { minutes: number; streak: number; comeback: boolean }): string {
	if (MILESTONE_LINES[opts.streak]) return MILESTONE_LINES[opts.streak];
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
	return 'Checked in. Thanks for keeping the book honest.';
}

// Fit checks: about the outfit and the confidence. Never the body.
export const FIT_LINES = [
	'Fit check filed. The outfit has entered the chat.',
	'On the wall. The mirror has been thanked for its service.',
	'Fit check posted. The wardrobe is feeling seen.',
	'Filed under: outfits with something to say.',
	'New fit on the wall. The coat hangers are talking.',
	'Posted. That outfit earned its spot.',
	'Fit check in. The ironing board accepts no credit.',
	'On the wall it goes. Strong outfit energy.'
] as const;

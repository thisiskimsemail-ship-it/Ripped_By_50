// The morning check-in: energy first thing, then Coach Chet's plan for the
// day, worked out from what's left of this week's goals, and a generous word.
// Written lines only, so every one passes the voice checklist (VOICE.md).
// Effort only. Never food, never bodies. Low energy or a gentle week gets
// the soft version, with no goal pressure at all.

export type Pair = [done: number, target: number];

export interface MorningFacts {
	energy: number;
	/** Days left in the week, today included (1 on Sunday, 7 on Monday). */
	daysLeft: number;
	active: Pair;
	cardio: Pair;
	weights: Pair;
	martha: Pair;
	/** Already moved 10+ minutes today. */
	movedToday: boolean;
	/** Tough week on, or roast level Off. */
	gentle: boolean;
	date: string;
}

export const CHEER = {
	high: [
		'Energy like that is a gift. Go and use it.',
		'You are flying this morning. I love to see it.',
		'That is a big-energy morning. Go get it.',
		'Look at you, up and buzzing. This is going to be a good one.'
	],
	mid: [
		'Steady is strong. You have got this.',
		'A solid start to the day. I am right behind you.',
		'Middle of the road still gets somewhere. Proud of you.',
		'Not flat, not flying. Perfect for getting it done.'
	],
	low: [
		'Thank you for being honest. Gentle counts, and so do you.',
		'Low days are part of it. You turning up here is the win.',
		'Go easy on yourself today. I am proud of you either way.',
		'Some mornings are slow. You still checked in, and that matters.'
	]
} as const;

export const LOW_PLAN = [
	'Ten easy minutes keeps the streak going. A slow walk is plenty. That is the whole plan.',
	'Keep it small today. Ten gentle minutes, a stretch or a stroll, and call it a win.',
	'Plan for today: ten easy minutes, then rest without a second thought.'
] as const;

export const MARTHA_NUDGE = [
	'And if there is time tonight, something made from scratch.',
	'Bonus round: a pot of soup or a proper salad from scratch.',
	'A from-scratch dinner tonight would be very Martha.'
] as const;

function pick<T>(list: readonly T[], date: string, salt = 0): T {
	const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000) + salt;
	return list[((day % list.length) + list.length) % list.length];
}

const left = ([done, target]: Pair) => Math.max(0, target - done);
const daysText = (d: number) => (d <= 1 ? 'today to do it' : `${d} days to do it`);
const count = (n: number, one: string) => (n === 1 ? `One ${one}` : `${['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][n] ?? n} ${one}s`);

/** Chet's plan for today. One suggestion, from what's left of the week. */
export function morningPlan(f: MorningFacts): string {
	if (f.energy <= 2 || f.gentle) return pick(LOW_PLAN, f.date);
	if (f.movedToday) return "Today's session is already in the bank. Anything more is a bonus.";

	const cardio = left(f.cardio);
	const weights = left(f.weights);
	const active = left(f.active);
	const martha = left(f.martha);
	const tail = martha > 0 && f.energy >= 3 ? ` ${pick(MARTHA_NUDGE, f.date, 1)}` : '';

	// Whichever is further behind for the days left goes first.
	if (cardio > 0 && cardio >= weights) {
		return `${count(cardio, 'cardio session')} to go and ${daysText(f.daysLeft)}. Thirty minutes of walking, running, riding, swimming or rowing today ticks one off.${tail}`;
	}
	if (weights > 0) {
		return `${count(weights, 'weights session')} to go and ${daysText(f.daysLeft)}. Thirty minutes of weights today ticks one off.${tail}`;
	}
	if (active > 0) {
		return `Cardio and weights are done for the week. Ten minutes of anything today keeps the streak rolling.${tail}`;
	}
	if (martha > 0) return `Every training goal ticked for the week. ${pick(MARTHA_NUDGE, f.date, 1)}`;
	return 'Every goal ticked for the week. Anything today is a bonus.';
}

/**
 * What kind of session the plan is pointing at, so Chet can suggest one of
 * his routines. Null when today's session is already done.
 */
export function planNeed(f: MorningFacts): 'cardio' | 'weights' | 'any' | null {
	if (f.movedToday) return null;
	if (f.energy <= 2 || f.gentle) return 'any';
	const cardio = left(f.cardio);
	const weights = left(f.weights);
	if (cardio > 0 && cardio >= weights) return 'cardio';
	if (weights > 0) return 'weights';
	return 'any';
}

/** The generous word that follows the plan. */
export function morningCheer(f: Pick<MorningFacts, 'energy' | 'date'>): string {
	const list = f.energy >= 4 ? CHEER.high : f.energy === 3 ? CHEER.mid : CHEER.low;
	return pick(list, f.date, f.energy);
}

// Coach Chet's line of the day on the Home screen.
//
// Chet is the app's voice: big-hearted hype, delivered deadpan. Every line
// follows docs/VOICE.md: about effort and the day, never bodies or food, no
// guilt. Anyone with roasting off gets the gentle lines.

export const COACH_NAME = 'Coach Chet';
export const COACH_PHOTO = '/coach/chet.jpg';

export type DayStatus = 'waiting' | 'started' | 'done' | 'rest';

export const COACH_LINES: Record<DayStatus, readonly string[]> = {
	waiting: [
		'Good news: today still has room for ten minutes. I checked.',
		"Reporting live from your shoes. They're ready when you are.",
		"Ten minutes counts. I don't make the rules. Actually, I do. Ten minutes counts.",
		"The board says 'not yet'. Lovely word, yet.",
		'No session filed so far. The day is young and so are we, roughly.',
		"Today's forecast: a 100% chance you can find ten minutes.",
		'Breaking: nothing yet. Developing story. I believe in the ending.',
		'A walk counts. Yoga counts. Dancing in the kitchen counts. I have ruled on this.'
	],
	started: [
		"You've started. A few more minutes and today is in the bag.",
		'Movement detected. Keep going to ten and it counts.',
		'Nearly there. Ten minutes makes it official.',
		"That's a start. Top it up to ten and I file it under 'done'."
	],
	done: [
		"Filed and confirmed. That's today done. I could do a lap.",
		"Today: done. In other news, you're on a roll.",
		'Session logged. This just in: you showed up.',
		"That's a tick. I'd high-five you, but I'm a picture.",
		'Done for today. The couch has been notified and is taking it well.',
		'Big energy. Day sorted. Back to you in the studio.',
		'Confirmed by our sources: you moved. Outstanding.',
		'Another one on the board. I have run out of ways to look impressed.'
	],
	rest: [
		'Rest day logged. Recovery is part of the program. I rest constantly.',
		'Rest day. Officially sanctioned. Feet up.',
		'Resting today. Smart. See you tomorrow.',
		'A planned rest is still a plan. Approved.'
	]
};

// No nudge, no joke at anyone's expense. Used when roast level is Off.
export const COACH_LINES_GENTLE: Record<DayStatus, readonly string[]> = {
	waiting: [
		'Ten minutes counts today. Any kind.',
		"Whenever you're ready. A short walk is a full tick.",
		'Today is open. Small is fine.',
		'No rush. Ten minutes any time today counts.'
	],
	started: ["You've started. A few more minutes and today counts.", 'Nearly there. Ten minutes makes it a full day.'],
	done: ["That's today done. Well played.", 'Session logged. Good work today.', 'Done for today. Nice one.', 'Another day on the board.'],
	rest: ['Rest day logged. Enjoy it.', 'Resting today. See you tomorrow.']
};

/** One line per day: it changes at midnight, not every time the screen opens. */
export function coachLine(opts: { status: DayStatus; gentle: boolean; date: string }): string {
	const special = opts.date.endsWith('-12-25') ? 'christmas' : opts.date.endsWith('-01-01') ? 'new-year' : null;
	if (special) return OCCASION_LINES[special][opts.status];
	const list = (opts.gentle ? COACH_LINES_GENTLE : COACH_LINES)[opts.status];
	const day = Math.floor(Date.parse(`${opts.date}T00:00:00Z`) / 86_400_000);
	return list[((day % list.length) + list.length) % list.length];
}

// ---- Milestones -------------------------------------------------------------
// One line that is both halves of Chet: the dry bit, then the warm bit.

export const CELEBRATION_LINES: Record<number, string> = {
	7: 'Seven days. Mildly impressive. Genuinely proud of you. Same time tomorrow?',
	14: "Two weeks. I've stopped pretending to be surprised. Really well done.",
	30: "Thirty days. This isn't a streak any more, it's a personality. A great one.",
	50: "Fifty days. The couch has stopped calling. I couldn't be prouder.",
	100: "One hundred days. I had a joke ready. I've got nothing. Just proud."
};

/** For anyone with roasting off: warm only. */
export const CELEBRATION_LINES_GENTLE: Record<number, string> = {
	7: "Seven days in a row. That's a real week of showing up. Well done.",
	14: 'Two weeks straight. Steady and solid. Proud of you.',
	30: "Thirty days. You kept turning up. That's the whole game. Lovely work.",
	50: 'Fifty days. Day after day, you turned up. So proud.',
	100: "One hundred days. That's remarkable. Truly well done."
};

export function celebrationLine(days: number, gentle: boolean): string {
	const lines = gentle ? CELEBRATION_LINES_GENTLE : CELEBRATION_LINES;
	return lines[days] ?? `${days} days straight. Well done.`;
}

// ---- Where the week stands ---------------------------------------------------
// One line under the side-by-side week. Each person is scored against their
// own targets, so this compares consistency only, never fitness. With roasts
// off there is no comparing at all.

const pct = (n: number) => Math.round(n * 100);

function daysLeftText(daysLeft: number): string {
	if (daysLeft <= 0) return 'Last day.';
	return daysLeft === 1 ? '1 day left.' : `${daysLeft} days left.`;
}

/**
 * `mine` and each friend's `percent` are 0 to 1. `daysLeft` is the number of
 * days after today in this week (Sunday is 0). Returns null with no friends.
 */
export function standingLine(opts: {
	mine: number;
	friends: { name: string; percent: number }[];
	daysLeft: number;
	gentle: boolean;
}): string | null {
	if (!opts.friends.length) return null;
	const left = daysLeftText(opts.daysLeft);
	const best = [...opts.friends].sort((a, b) => b.percent - a.percent)[0];
	const mine = pct(opts.mine);
	const theirs = pct(best.percent);
	const everyone = opts.friends.length === 1 ? 'Both of you' : 'All of you';

	if (mine >= 100 && opts.friends.every((f) => pct(f.percent) >= 100)) return `${everyone}, every target. I have nothing to add. Proud.`;
	if (opts.gentle) {
		if (mine === 0 && theirs === 0) return `A fresh week. Start whenever you like. ${left}`;
		return `Good week so far. ${left}`;
	}
	if (mine === 0 && theirs === 0) return `The week is wide open. First to move sets the pace. ${left}`;
	if (mine === theirs) return `Dead level. I can't split you. ${left}`;
	const gap = Math.abs(mine - theirs);
	if (mine > theirs) return gap < 10 ? `You're ahead by a nose. ${left}` : `You're setting the pace this week. ${left}`;
	return gap < 10 ? `${best.name} is ahead by a nose. ${left}` : `${best.name} is setting the pace this week. ${left}`;
}

// ---- The Sunday recap ---------------------------------------------------------
// Chet's verdict on a finished week. The week is won on each person's
// percentage of their OWN targets, so this is about consistency only. A tie
// means everyone tied wins. Nobody is ever called the loser, and with roasts
// off there is no talk of winning at all.

/** "Kim", "Kim and Kate", "Kim, Kate and Jo". */
export function nameList(names: string[]): string {
	if (names.length <= 1) return names[0] ?? '';
	return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Who took the week, as a headline. `people[].me` marks the reader. */
export function recapHeadline(people: { name: string; percent: number; me: boolean }[]): string {
	if (people.length < 2) return 'Your week';
	const top = Math.max(...people.map((p) => Math.round(p.percent * 100)));
	if (top === 0) return 'A quiet week';
	const winners = people.filter((p) => Math.round(p.percent * 100) === top);
	if (winners.length === people.length) return people.length === 2 ? 'A dead heat' : 'An all-way tie';
	if (winners.length > 1) return `${nameList(winners.map((w) => (w.me ? 'You' : w.name)))} share the week`;
	return winners[0].me ? 'You take the week' : `${winners[0].name} takes the week`;
}

export function recapLine(people: { name: string; percent: number; me: boolean }[], gentle: boolean): string {
	const pcts = people.map((p) => Math.round(p.percent * 100));
	const top = Math.max(0, ...pcts);
	const me = people.find((p) => p.me);
	const mine = me ? Math.round(me.percent * 100) : 0;
	const solo = people.length < 2;

	if (top === 0) return 'A quiet week. They happen. Monday is a clean board.';
	if (pcts.every((p) => p >= 100)) return solo ? 'Every target, hit. I have no notes. Only pride.' : "Every target, everyone. I've checked twice. Proud of the lot of you.";
	if (gentle || solo) {
		if (mine >= 100) return 'Every target, hit. I have no notes. Only pride.';
		return mine > 0 ? "Week done. You showed up, and that's the part that counts." : 'A quiet one for you. That is allowed. Monday is a clean board.';
	}
	const winners = people.filter((p) => Math.round(p.percent * 100) === top);
	if (winners.length === people.length) return "I can't split you. You all take the week. A draw and a triumph.";
	if (winners.some((w) => w.me)) return winners.length > 1 ? 'A shared win. I am counting it for each of you.' : 'The week is yours. It was earned one day at a time. Same again?';
	return `${nameList(winners.map((w) => w.name))} took this one. Monday is a clean board, and I like your chances.`;
}

// ---- Special days -------------------------------------------------------------
// Christmas Day and New Year's Day. Warm for everyone, no cheek, no pressure:
// these lines are the same whatever the roast level. Nothing about food.

type SpecialDay = 'christmas' | 'new-year';

export const OCCASION_LINES: Record<SpecialDay, Record<DayStatus, string>> = {
	christmas: {
		waiting: 'Merry Christmas. Ten minutes counts today, and so does a proper rest. Your call entirely.',
		started: 'Merry Christmas. You have started. A few more minutes and today counts.',
		done: 'You moved on Christmas Day. That goes straight on the nice list. Merry Christmas.',
		rest: 'Merry Christmas. Rest day logged, and very well chosen.'
	},
	'new-year': {
		waiting: 'Happy New Year. A fresh page. Ten minutes would be a lovely first line.',
		started: 'Happy New Year. You have started. A few more minutes and day one counts.',
		done: 'First session of the year, filed. A strong opening. Happy New Year.',
		rest: 'Happy New Year. Starting with a rest day. Sensible. I approve.'
	}
};

/** What Chet says when you log on a special day. */
export const OCCASION_LOGGED: Record<SpecialDay, string> = {
	christmas: 'Logged on Christmas Day. I have put up the tinsel in your honour.',
	'new-year': 'First one of the year. I arranged fireworks. Happy New Year.'
};

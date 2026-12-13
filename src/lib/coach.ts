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
	const list = (opts.gentle ? COACH_LINES_GENTLE : COACH_LINES)[opts.status];
	const day = Math.floor(Date.parse(`${opts.date}T00:00:00Z`) / 86_400_000);
	return list[((day % list.length) + list.length) % list.length];
}

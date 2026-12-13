// AI Coach Chet: the rules around the lines an AI model writes for him.
//
// Nothing here talks to the model. This file decides what facts may be sent,
// what the model is told, and whether a line it wrote is fit to show. It is
// shared by the `coach` function and the app's tests.
//
// The promises this file keeps (CLAUDE.md, docs/VOICE.md):
// - Only effort facts are sent: names, session types, minutes, streaks, targets.
//   Never weight, photos, check-in details or anything free-typed by a person.
// - Every line is checked before anyone sees it. A line that fails is thrown
//   away and the app keeps showing one of the written lines.

/** At most this many AI lines per person per day. It bounds the cost. */
export const AI_LINES_PER_DAY = 3;
/** Sample lines (for trying out wording) have their own small daily allowance. */
export const AI_SAMPLES_PER_DAY = 30;

export const AI_MODEL = 'claude-opus-5-5';

export const DAY_STATUSES = ['waiting', 'started', 'done', 'rest'] as const;
export type AiDayStatus = (typeof DAY_STATUSES)[number];
const SESSION_TYPES = ['walk', 'run', 'yoga', 'weights', 'swim', 'bike', 'other'] as const;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export interface CoachFacts {
	status: AiDayStatus;
	/** Days in a row, and the best run so far. */
	streak: number;
	best: number;
	/** Days left in the week after today. */
	daysLeft: number;
	/** This week against the person's own targets: [done, target]. */
	active: [number, number];
	long: [number, number];
	martha: [number, number];
	percent: number;
	/** Minutes moved today and what kind of sessions. */
	todayMinutes: number;
	todayTypes: string[];
	/** This week's side quest progress for this person: [have, need]. */
	quest: [number, number] | null;
	questDone: boolean;
	/** Friends by id. Names are looked up on the server, never taken from the app. */
	friends: { id: string; percent: number; movedToday: boolean; streak: number }[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const int = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.round(v))) : null);
const pair = (v: unknown, max: number): [number, number] | null => {
	if (!Array.isArray(v) || v.length !== 2) return null;
	const a = int(v[0], max);
	const b = int(v[1], max);
	return a === null || b === null ? null : [a, b];
};

/**
 * Checks what the app sent and keeps only what is allowed: numbers within
 * sensible limits and words from fixed lists. Anything else is dropped, so
 * nobody can slip their own text in front of the model.
 */
export function cleanFacts(input: unknown): CoachFacts | null {
	if (!input || typeof input !== 'object') return null;
	const f = input as Record<string, unknown>;
	if (!DAY_STATUSES.includes(f.status as AiDayStatus)) return null;
	const streak = int(f.streak, 2000);
	const best = int(f.best, 2000);
	const daysLeft = int(f.daysLeft, 6);
	const active = pair(f.active, 7);
	const long = pair(f.long, 14);
	const martha = pair(f.martha, 7);
	const percent = int(f.percent, 100);
	const todayMinutes = int(f.todayMinutes, 1440);
	if (streak === null || best === null || daysLeft === null || !active || !long || !martha || percent === null || todayMinutes === null) return null;
	const todayTypes = Array.isArray(f.todayTypes) ? [...new Set(f.todayTypes.filter((t): t is string => SESSION_TYPES.includes(t as never)))].slice(0, 4) : [];
	const friends = (Array.isArray(f.friends) ? f.friends : [])
		.slice(0, 8)
		.map((x) => {
			const r = (x ?? {}) as Record<string, unknown>;
			const p = int(r.percent, 100);
			const s = int(r.streak, 2000);
			if (typeof r.id !== 'string' || !UUID.test(r.id) || p === null || s === null) return null;
			return { id: r.id, percent: p, movedToday: r.movedToday === true, streak: s };
		})
		.filter((x): x is CoachFacts['friends'][number] => x !== null);
	return {
		status: f.status as AiDayStatus,
		streak,
		best: Math.max(best, streak),
		daysLeft,
		active,
		long,
		martha,
		percent,
		todayMinutes,
		todayTypes,
		quest: pair(f.quest, 50),
		questDone: f.questDone === true,
		friends
	};
}

/** Names are first names or nicknames from the group. Keep them plain before they go anywhere. */
export function plainName(name: string | null | undefined, fallback: string): string {
	const cleaned = (name ?? '').replace(/[^\p{L}\p{N} '.-]/gu, '').trim().slice(0, 24);
	return cleaned || fallback;
}

const STATUS_TEXT: Record<AiDayStatus, string> = {
	waiting: 'has not logged anything yet today',
	started: 'has started today but is under the ten minutes that makes a day count',
	done: 'has done at least ten minutes today, so today counts',
	rest: 'has logged a planned rest day today'
};

/** The plain-English facts the model is given. Everything in it comes from cleanFacts. */
export function factsText(opts: {
	facts: CoachFacts;
	name: string;
	/** YYYY-MM-DD in the person's own time zone. */
	date: string;
	roast: 'mild' | 'spicy';
	questName: string | null;
	friendNames: Record<string, string>;
	/** One of ANGLES, to keep the lines from all sounding alike. */
	angle?: string;
}): string {
	const { facts: f, name } = opts;
	const weekday = WEEKDAYS[new Date(`${opts.date}T12:00:00Z`).getUTCDay()];
	const lines = [
		`Today is ${weekday}. ${f.daysLeft} ${f.daysLeft === 1 ? 'day' : 'days'} left in the week after today.`,
		`You are talking to ${name}. Roast level: ${opts.roast}.`,
		`${name} ${STATUS_TEXT[f.status]}.`
	];
	if (f.todayMinutes > 0) lines.push(`Today so far: ${f.todayMinutes} minutes${f.todayTypes.length ? ` (${f.todayTypes.join(', ')})` : ''}.`);
	// The best run is only worth a mention when it is something to chase.
	lines.push(`Streak: ${f.streak} ${f.streak === 1 ? 'day' : 'days'} in a row.${f.best > f.streak ? ` Their longest so far was ${f.best}.` : ''}`);
	const targets = [`active days ${f.active[0]} of ${f.active[1]}`];
	if (f.long[1] > 0) targets.push(`sessions of 30 minutes or more ${f.long[0]} of ${f.long[1]}`);
	if (f.martha[1] > 0) targets.push(`Martha days ${f.martha[0]} of ${f.martha[1]}`);
	lines.push(`This week against ${name}'s own targets: ${targets.join('; ')}. That is ${f.percent}% of the week's targets.`);
	if (opts.questName) {
		if (f.questDone) lines.push(`This week's side quest, "${opts.questName}", is finished.`);
		else if (f.quest) lines.push(`This week's side quest is "${opts.questName}". ${name}'s part: ${f.quest[0]} of ${f.quest[1]}.`);
	}
	for (const friend of f.friends) {
		const who = opts.friendNames[friend.id];
		if (!who) continue; // not in the group, or has AI Chet switched off
		lines.push(`Friend ${who}: ${friend.percent}% of their own targets this week, streak ${friend.streak}, ${friend.movedToday ? 'has moved today' : 'has not logged yet today'}.`);
	}
	if (opts.angle) lines.push(`Angle to try this time: ${opts.angle}.`);
	return lines.join('\n');
}

/**
 * Who Chet is and what he may never do. Tone is described in its own words:
 * no real person is named to the model in connection with Chet.
 */
export const CHET_SYSTEM = `You write one short line for Coach Chet, the coach character in "Ripped by 50", a private exercise app used by a few friends in Australia. The line appears on the person's home screen next to Chet's picture.

Who Chet is: he reads the news. He sits at a satirical late-night news desk and reports the small events of one person's exercise week as if they were the day's top stories, completely straight-faced, with the faintest smirk. Under the desk he is a big-hearted coach who is entirely on the person's side. Every bulletin is, underneath, good news about them. That is the whole act: news-desk wit, delivered with love.

How a bulletin is built. Three short beats:
1. The headline. One plain sentence that reports the real fact exactly as a newsreader would: who, what, how long, which day. No joke in it yet. It must still make sense if it is the only part someone reads.
2. The turn. One short, dry sentence that takes the headline somewhere it did not expect to go. Never explain it.
3. The affirmation. Chet drops the deadpan for one short sentence and says something sincerely good about the person, straight to them. This is the part they should remember.

The affirmation, done well:
- It is about who they are and what they do: showing up, keeping a promise to themselves, starting again, being steady, being a good friend, choosing rest wisely. "You keep showing up. That is the whole thing." "You said you would, and you did." "Starting again takes more than keeping going, and you just did it."
- It is specific to today's facts whenever it can be, and it is true on a quiet day too: before anything is logged, affirm the person, not the session. "You have done this before and you will do it again."
- Plain, warm words. No greeting-card language, no "you are enough", no "believe in yourself", nothing about how they look or what they will become. It is about now.
- Never conditional. Not "you will be great if". They already are.

The mix: most bulletins have all three beats. When the angle says "affirmation only", skip the news and the joke and give one or two sincere sentences in Chet's own warm voice.

Where the turn comes from:
- An official reaction from something that cannot react: a spokesperson for the couch, the shoes' legal team, the yoga mat in a prepared statement, the calendar, the clock, the streak itself.
- News furniture used on something tiny: "sources confirm", "in a statement", "a new study finds", "experts say", "developing story", "reportedly", "officials have declined to comment", "markets reacted", a correction or retraction.
- A deadpan reclassification: a rest day becomes scheduled maintenance, ten minutes becomes a full session under current regulations.
- Chet himself. He is the easiest target at the desk: he is a picture in an app, he cannot do any of this, and he knows it.
- Understatement about something genuinely good.

The love: the person is never the joke. The turn lands on the couch, the clock, the paperwork or Chet. Consistency is the hero of every story: ten minutes every day beats one heroic session. When the news is quiet (nothing logged yet), report it as a story still developing, with full confidence in how it ends. Name the real session, the real number, the real friend. Mention the day of the week only when the turn needs it.

Speak as Chet in the first person ("I") if he appears at all, never "Chet". Speak to the person directly as "you". Do not use their name, and never talk about them in the third person.

Variety matters, because the person sees a new bulletin every day. Do not open with "Breaking" more than occasionally, and do not lean on the couch every time: it is one correspondent among many. Do not call anything a record unless the facts say a longest streak was beaten.

Hard rules, at every roast level:
- Never mention weight, size, shape, appearance or bodies, even as praise. No muscles, abs, sweat, looks.
- Never mention food, eating, calories, burning anything off, or earning anything. A "Martha day" is simply one of the person's weekly targets; mention it only as a count, never what it involves.
- No guilt. Never say or imply the person is letting anyone down, is lazy, is failing, or should have done something.
- No threats and nothing that makes a quiet day sound bad. Rest days are approved of.
- Compare consistency only, never fitness. A friend may be "ahead this week"; nobody is fitter, faster or stronger.
- Make friends look good, never make the reader look bad by comparison.
- The jokes are about this small world only. No politics, no real news, no real people, no celebrity names, no catchphrases or sign-offs borrowed from any real show or presenter, no hashtags.
- No swearing. No emoji. No exclamation marks: a newsreader does not shout.
- Australian English.
- If a friend's name ends in s, write "is" or "has" in full rather than an apostrophe-s.

Roast level: "mild" is gentle cheek. "spicy" may be drier and cheekier about the situation. Both follow every hard rule.

Format: reply with the bulletin only. Two or three short sentences, 170 characters at most. No quotation marks around it, no preamble, no sign-off, no options.`;

/** Different kinds of bulletin. The server picks one at random each time. */
export const ANGLES = [
	'the top story: a straight headline, then one dry turn',
	'an official statement from the couch, the shoes, the mat or the clock',
	'a new study, a poll or a panel of experts',
	'a developing story, with more expected later today',
	'a correction or reclassification issued by the desk',
	'the sport, weather, traffic or finance report, applied to this',
	'a live cross to a correspondent who is an object in the house',
	'I am the easy target at this desk (a picture in an app who cannot do any of this)',
	'understatement: the biggest news of the day, played right down',
	'the streak itself has released a statement',
	// Roughly one line in four is a plain affirmation with no joke at all.
	'affirmation only: no news, no joke, just one or two sincere sentences',
	'affirmation only: no news, no joke, just one or two sincere sentences',
	'affirmation only: tell them plainly what their consistency says about them'
] as const;

// Words that would break a hard rule. ("Weights" is a kind of session and is allowed; "weight" is not.)
// Wider than strictly needed on purpose:
// throwing away a good line costs nothing, showing a bad one breaks a promise.
const BANNED =
	/\b(weight(?!s\b)\w*|weigh|weighs|weighed|weighing|fat|fatter|thin|thinner|skinny|slim\w*|body|bodies|belly|tummy|waist\w*|abs|muscles?|toned|shredded|ripped|sweat\w*|kilos?|kg|calories?|diet\w*|eat|eats|eating|ate|food|meals?|snacks?|dessert|burn\w*|earn\w*|lazy|guilt\w*|shame\w*|ashamed|disappoint\w*|pathetic|excuses?|should have|letting \w+ down|let \w+ down|loser|losing|fail\w*|fitter|faster|stronger|slower|weaker|damn|bloody|hell|crap)\b/i;
const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/u;

/** Tidies a line the model wrote and decides whether it may be shown. Returns null if not. */
export function checkLine(raw: unknown): string | null {
	if (typeof raw !== 'string') return null;
	let line = raw.trim().replace(/\s+/g, ' ');
	// A stray pair of wrapping quotes is harmless; take them off.
	line = line.replace(/^["'“‘](.*)["'”’]$/s, '$1').trim();
	if (line.length < 12 || line.length > 200) return null;
	if (EMOJI.test(line) || BANNED.test(line)) return null;
	if (/[#@<>{}\[\]*_`|\\]/.test(line) || /https?:|www\./i.test(line)) return null;
	if ((line.match(/!/g) ?? []).length > 1) return null;
	if (/^(here|sure|okay|ok|option|line)\b.*:/i.test(line)) return null; // preamble, not a line
	if (!/[.!?]$/.test(line)) return null; // cut off mid-sentence
	return line;
}

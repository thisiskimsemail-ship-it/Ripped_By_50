// Notification rules and wording. Plain TypeScript with no imports, so the
// same file runs inside the Supabase function and in the app's tests.
//
// Every line follows docs/VOICE.md: fact first, the joke is on the situation
// (never the person), nothing about bodies, appearance or food, no guilt.
// Titles stay under 30 characters and bodies around 110.

export interface Push {
	title: string;
	body: string;
	/** Where tapping the notification goes. */
	url: string;
	/** Notifications with the same tag replace each other on the phone. */
	tag: string;
	/** Picture shown beside it, where the phone allows (not iPhones). */
	icon?: string;
}

// Coach Chet is the app's voice. News about the group comes from him.
// Words written by a person (comments, chat) stay under that person's name.
export const COACH = { name: 'Coach Chet', icon: '/coach/chet-192.png' } as const;

/** Minutes since midnight for 'HH:MM' or 'HH:MM:SS'. */
function minutesOf(time: string): number {
	const [h, m] = time.split(':').map(Number);
	return h * 60 + m;
}

/** The time right now in a time zone, as minutes since midnight. */
export function localMinutes(now: Date, timeZone: string): number {
	const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
	const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
	return get('hour') * 60 + get('minute');
}

/**
 * True during someone's quiet hours, in their own time zone. Quiet hours can
 * run past midnight (9pm to 7am). The start is quiet; the end is not.
 * The same start and end means no quiet hours.
 */
export function inQuietHours(now: Date, timeZone: string, start: string, end: string): boolean {
	const s = minutesOf(start);
	const e = minutesOf(end);
	if (s === e) return false;
	const t = localMinutes(now, timeZone);
	return s < e ? t >= s && t < e : t >= s || t < e;
}

export interface Recipient {
	muted: boolean;
	time_zone: string;
	quiet_start: string;
	quiet_end: string;
}

/** How much news about the group a person wants. Chet's own reminders are separate. */
export type NotifyLevel = 'all' | 'important' | 'reminders';
export type NewsKind = 'activity' | 'reaction' | 'comment' | 'chat' | 'milestone' | 'quest';

/**
 * Does this person want this kind of news? 'important' keeps words from
 * people and big moments, and drops "a friend logged" and reactions.
 * 'reminders' drops all news about the group.
 */
export function wantsNews(level: string | null | undefined, kind: NewsKind): boolean {
	if (level === 'reminders') return false;
	if (level === 'important') return kind !== 'activity' && kind !== 'reaction';
	return true;
}

/** Muted people and people in quiet hours get nothing. Nothing is saved up. */
export function shouldNotify(r: Recipient, now: Date): boolean {
	if (r.muted) return false;
	return !inQuietHours(now, r.time_zone || 'Australia/Melbourne', r.quiet_start, r.quiet_end);
}

const short = (name: string, max: number) => (name.length > max ? `${name.slice(0, max - 1)}…` : name);
export const pickFrom = <T>(list: readonly T[], n: number): T => list[Math.abs(Math.floor(n)) % list.length];

const DOING: Record<string, string> = {
	walk: 'walking',
	run: 'running',
	yoga: 'yoga',
	weights: 'weights',
	swim: 'swimming',
	row: 'rowing',
	bike: 'riding'
};

/** "30 minutes of yoga", or just "30 minutes" for "other". */
export function sessionPhrase(minutes: number, type: string): string {
	const what = DOING[type];
	return what ? `${minutes} minutes of ${what}` : `${minutes} minutes`;
}

// {n} = name, {s} = "30 minutes of yoga".
export const FRIEND_LOGGED = [
	'{n} just did {s}. Your turn.',
	'{n} just did {s}. Go and cheer them on.',
	'{n} is in for today. {s}. Send a Fire.',
	'{n} has logged {s}. Love to see it.',
	'{s} for {n}. Outstanding.',
	'{n} just logged {s}. That is showing up.',
	'{n} is on the board. {s}. Reactions are open.',
	'{n} did {s}. Big effort. Tell them.'
] as const;

// For anyone with roasting off: the fact and a cheer, no nudge.
export const FRIEND_LOGGED_GENTLE = [
	'{n} just did {s}.',
	'{n} just did {s}. Send a Fire.',
	'{n} has logged {s}. Nice one to cheer on.',
	"{n}'s in for today. {s}.",
	'{s} for {n}. On the board.',
	'{n} just filed {s}.',
	'News in: {n}, {s}.',
	'{n} did {s}. Reactions are open.'
] as const;

export function friendLogged(opts: { name: string; minutes: number; type: string; gentle: boolean; activityId: string }, n: number): Push {
	const line = pickFrom(opts.gentle ? FRIEND_LOGGED_GENTLE : FRIEND_LOGGED, n);
	const body = line.replace('{n}', short(opts.name, 24)).replace('{s}', sessionPhrase(opts.minutes, opts.type));
	return {
		title: COACH.name,
		icon: COACH.icon,
		// A line may start with the session ("30 minutes…"), which reads fine as is.
		body,
		url: '/feed',
		tag: `activity:${opts.activityId}`
	};
}

const REACTION_NAMES: Record<string, string> = { fire: '🔥', strong: '💪', clap: '👏', hands: '🙌', laugh: '😂', heart: '❤️', star: '⭐', unicorn: '🦄', rooster: '🐓' };
const POSTS: Record<string, string> = { activity: 'your session', checkin: 'your check-in', fit: 'your fit check' };

// {n} = name, {r} = the reaction, {p} = "your session".
export const REACTED = [
	'{n} sent a {r} on {p}.',
	'A {r} from {n} on {p}. Deserved.',
	'{n} saw {p} and sent a {r}.',
	'Incoming {r} from {n}, for {p}.',
	'{n} loved {p}. One {r} for you.',
	'{n} is cheering. A {r} on {p}.',
	'One {r} from {n} for {p}. Well deserved.',
	'{n} left a {r} on {p}. The crowd goes wild.'
] as const;

export function reacted(opts: { name: string; kind: string; targetKind: string; targetId: string }, n: number): Push {
	const body = pickFrom(REACTED, n)
		.replace('{n}', short(opts.name, 24))
		.replace('{r}', REACTION_NAMES[opts.kind] ?? 'reaction')
		.replace('{p}', POSTS[opts.targetKind] ?? 'your post');
	return { title: COACH.name, icon: COACH.icon, body, url: '/feed', tag: `reaction:${opts.targetKind}:${opts.targetId}` };
}

// The body of a comment notification is the comment itself, so the variety
// is in the title. {n} = name.
export const COMMENT_TITLES = [
	'{n} replied',
	'Word from {n}',
	'{n} has thoughts',
	'{n} wrote back',
	'A note from {n}',
	'{n} chimed in',
	'{n} says',
	'Reply from {n}'
] as const;

export function commented(opts: { name: string; body: string; commentId: string }, n: number): Push {
	const text = opts.body.trim().replace(/\s+/g, ' ');
	return {
		title: pickFrom(COMMENT_TITLES, n).replace('{n}', short(opts.name, 14)),
		body: text.length > 110 ? `${text.slice(0, 109)}…` : text,
		url: '/feed',
		tag: `comment:${opts.commentId}`
	};
}

/** A chat message. The person's name is the title and their words are the body. */
export function chatMessage(opts: { name: string; body: string | null; hasPhoto: boolean; groupId: string }): Push {
	const text = (opts.body ?? '').trim().replace(/\s+/g, ' ');
	const words = text.length > 110 ? `${text.slice(0, 109)}…` : text;
	return {
		title: short(opts.name, 30),
		body: words || (opts.hasPhoto ? 'Sent a photo.' : 'Sent a message.'),
		url: '/chat',
		// One per group: a newer message replaces the older notification.
		tag: `chat:${opts.groupId}`
	};
}

/**
 * The once-only key for a chat notification. It changes each time the person
 * opens the chat, so a burst of messages buzzes once, and the next message
 * after they've caught up buzzes again.
 */
export function chatKey(groupId: string, recipientId: string, lastReadAt: string | null): string {
	return `chat:${groupId}:${recipientId}:${lastReadAt ? new Date(lastReadAt).getTime() : 'never'}`;
}

// ---- Evening reminders from Coach Chet ------------------------------------
// Two a day at most, and only if the person hasn't done ten minutes and
// hasn't taken a rest day. The first is gentle. The second is cheekier,
// matched to the person's roast level. Roasting off gets encouragement only.

/** First reminder (6pm by default). Gentle for everyone. */
export const NUDGE_FIRST = [
	"Ten minutes. That's all today needs. You've got this.",
	'Still time today. Ten minutes and it counts.',
	'Ten minutes this evening and the day is sorted.',
	'A short walk counts. Shoes on, out the door.',
	"Today's not logged yet. Plenty of evening left. I back you.",
	'Quick one tonight? Ten minutes makes it official.',
	'You get to move today. Ten minutes does it.',
	'Shoes on, ten minutes, done. I will be cheering.'
] as const;

/** Second reminder (8pm by default), roast level Mild. */
export const NUDGE_SECOND_MILD = [
	'Still time for ten minutes. I believe in you.',
	'Ten minutes now and the day is yours.',
	'Last call for today. Ten minutes, any kind.',
	'A lap of the block counts. Go and get it.',
	'Ten minutes now and tomorrow-you says thanks.',
	"There's still a tick going tonight. Ten minutes gets it.",
	'One short session before bed. You are well up to it.',
	'One small session before bed. I believe in you, and in short walks.'
] as const;

/** Second reminder, roast level Spicy. Roasts the effort and the day, never the person. */
export const NUDGE_SECOND_SPICY = [
	'Ten minutes. Up you get. I am already clapping.',
	'Come on, legend. Ten minutes. You know you can.',
	"The day's not done and neither are you. Ten minutes.",
	'Shoes. On. Ten minutes. Go.',
	'I will not stop believing in you. Ten minutes makes me quieter.',
	'Ten minutes. You have spent longer choosing what to watch.',
	"It's late and I'm still here backing you. Ten minutes, let's go.",
	'One lap of the block. That is the whole ask. Go on.'
] as const;

/** Both reminders when roast level is Off: a plain, kind prompt. */
export const NUDGE_GENTLE = [
	'Ten minutes any time this evening counts.',
	'Still time today if you feel like it. Small is fine.',
	'A short walk tonight would count as a full day.',
	'Today is still open. Ten minutes does it.',
	'If you have ten minutes tonight, it counts.',
	'A gentle stretch counts. So does a walk.',
	"There's room for a short one this evening.",
	'No rush. Ten minutes before bed still counts.'
] as const;

export type Roast = 'off' | 'mild' | 'spicy';

export function nudge(opts: { which: 1 | 2; roast: Roast; date: string; toughWeek?: boolean }, n: number): Push {
	const list = opts.toughWeek ? NUDGE_TOUGH_WEEK : opts.roast === 'off' ? NUDGE_GENTLE : opts.which === 1 ? NUDGE_FIRST : opts.roast === 'spicy' ? NUDGE_SECOND_SPICY : NUDGE_SECOND_MILD;
	return { title: COACH.name, icon: COACH.icon, body: pickFrom(list, n), url: '/log', tag: `nudge:${opts.date}` };
}

/**
 * Which reminder is due right now for someone, if any. A reminder is due
 * from its set time for `windowMinutes` (the job runs every 15 minutes, so a
 * 30-minute window means a late run still catches it). If both are due at
 * once, the later one wins. Times are in the person's own time zone.
 */
export function dueNudge(now: Date, timeZone: string, first: string, second: string, windowMinutes = 30): 1 | 2 | null {
	const t = localMinutes(now, timeZone);
	const due = (time: string) => {
		const start = minutesOf(time);
		return t >= start && t < start + windowMinutes;
	};
	return due(second) ? 2 : due(first) ? 1 : null;
}

/** The date right now in a time zone, as YYYY-MM-DD. */
export function localDay(now: Date, timeZone: string): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** Should this person get a reminder? Not if they've done ten minutes or are resting today. */
export function needsNudge(minutesToday: number, restToday: boolean): boolean {
	return minutesToday < 10 && !restToday;
}

// ---- A friend hit a streak milestone ---------------------------------------
// Sent when someone taps "Tell Kate" on their milestone screen.

export const MILESTONE_DAYS = [7, 14, 30, 50, 100] as const;

export const FRIEND_MILESTONE = [
	(name: string, days: number) => `${name} just hit ${days} days straight. Go and make a fuss.`,
	(name: string, days: number) => `${days} days in a row for ${name}. Send something nice.`,
	(name: string, days: number) => `${days} days straight for ${name}. That deserves applause.`,
	(name: string, days: number) => `${name}: ${days} days running. I'm proud. You should be too.`,
	(name: string, days: number) => `Milestone. ${name}, ${days} days straight. Outstanding.`,
	(name: string, days: number) => `${name} has done ${days} days in a row. That deserves a clap at least.`,
	(name: string, days: number) => `${days} days for ${name}. Consistency like that should be noticed. Notice it.`,
	(name: string, days: number) => `${name} is ${days} days deep. A quick well-done goes a long way.`
] as const;

export const FRIEND_MILESTONE_GENTLE = [
	(name: string, days: number) => `${name} reached ${days} days straight. Lovely news.`,
	(name: string, days: number) => `${days} days in a row for ${name}. Worth a well-done.`,
	(name: string, days: number) => `${name} has hit ${days} days straight. A kind word would be welcome.`
] as const;

export function friendMilestone(opts: { name: string; days: number; gentle: boolean }, n: number): Push {
	const line = pickFrom(opts.gentle ? FRIEND_MILESTONE_GENTLE : FRIEND_MILESTONE, n);
	return { title: COACH.name, icon: COACH.icon, body: line(opts.name, opts.days), url: '/feed', tag: `milestone:${opts.days}` };
}

// ---- Coach Chet in the group chat ---------------------------------------------
// Written lines for the chat. Said to the whole group, so no names and no
// counting people ("both of you" would be wrong in a group of three).

/** Everyone in the group has done their ten minutes today. */
export const ALL_MOVED = [
	"That's everyone moved today. Every one of you. Proud of this group.",
	'Full house. Everybody showed up today. That is how it is done.',
	"Everyone's in today. That's a team. Love it.",
	'All of you, today, done. So proud.'
] as const;

/** Someone spoke to Chet while a tough week or roast Off is on in the group, or on a special day. */
export const CHAT_GENTLE = [
	"I'm here, and I'm on your side. Whatever today holds, that's enough.",
	"Heard you. No pressure from me. I'm in your corner.",
	"Right here. Go easy. Showing up counts, and you're here."
] as const;

/** Someone spoke to Chet and the AI line didn't arrive or didn't pass the checks. */
export const CHAT_FALLBACK = [
	"Heard you. I'm cheering from here. Keep going.",
	"I'm with you. Ten minutes today and I'm a happy coach.",
	'Loud and clear. Backing this group, all the way.'
] as const;

/** Chet has used up his replies for the day. */
export const CHAT_CAP = "That's me talked out for today. Back tomorrow. Proud of you lot.";

// ---- Coach Chet's comments on posts -------------------------------------------
// One comment under a session when it is a moment worth marking, and a bit of
// outfit hype under a fit check. Written lines; the AI may write the session
// ones instead when the person has it on.

export type Moment = 'milestone' | 'comeback' | 'longest' | 'quest' | 'targets' | 'dog' | 'early' | 'late' | 'quick' | 'solid';
/** The big ones always get a comment. The rest are light moments, now and then. */
export const BIG_MOMENTS: readonly Moment[] = ['milestone', 'comeback', 'longest', 'quest', 'targets'];

type CommentFacts = { minutes: number; days: number; dog: string };
export const SESSION_COMMENTS: Record<Moment, readonly ((f: CommentFacts) => string)[]> = {
	milestone: [
		(f) => `${f.days} days straight, and this is the session that did it. Huge. 🔥`,
		(f) => `Day ${f.days}. Right here. So proud of this one.`,
		(f) => `That makes ${f.days} in a row. Look at what you have built.`
	],
	comeback: [
		() => "And you're back. Starting again is the hard part, and you just did it.",
		() => 'There it is. Back at it. This one means a lot.',
		() => "Welcome back. That's the one that matters most."
	],
	longest: [
		(f) => `${f.minutes} minutes. Your longest yet. Look at you go. 🚀`,
		(f) => `New longest session: ${f.minutes} minutes. That's a big one.`,
		(f) => `${f.minutes} minutes. You have never gone longer. Outstanding.`
	],
	quest: [() => 'Side quest finished, right here. Love it. 🏆', () => "That's the side quest done. This is the one that did it."],
	targets: [() => "That's every target for the week, done. Outstanding. 🥇", () => "Week's targets, all of them. This is the session that finished it."],
	dog: [(f) => `${f.dog} approves. So do I.`, (f) => `Best training partner in the business, ${f.dog}.`, (f) => `${f.dog} had a great time. I can tell from here.`],
	early: [() => 'Up and done before the day got going. Love an early one. ☀️', () => "Early one. The day's already won."],
	late: [() => 'Squeezed it in before bed. Still counts. Always counts.', () => "Late one. Got it done anyway. That's the stuff."],
	quick: [() => 'Short and done. Ten minutes is a win every single time.', () => "Quick one, in the bank. That's how streaks get built."],
	// Every session of 30 minutes or more gets a word from Chet (Kim's decision, 14 Dec 2026).
	solid: [
		(f) => `${f.minutes} minutes. That is a proper session. Love it. 🔥`,
		(f) => `${f.minutes} minutes in the bank. You showed up properly today.`,
		(f) => `Look at that, ${f.minutes} minutes. So proud of this one. 💪`,
		(f) => `${f.minutes} minutes of real effort. That is how it's done.`,
		(f) => `${f.minutes} solid minutes. Big tick from your coach. 🙌`,
		(f) => `There it is. ${f.minutes} minutes, done and dusted. Outstanding. ✨`
	]
};
/** A big moment during a tough week, with roast Off, or on a special day. */
export const SESSION_COMMENTS_GENTLE = ["That's a big one. Quietly very proud of you.", 'Look at that. Well done, truly.'] as const;

/**
 * Fit checks: Chet hypes the outfit and the look (Kim's decision, 13 Dec 2026).
 * He can't see the photo, so nothing here names a colour or an item. Never
 * size, shape, weight or any part of the body.
 */
export const FIT_CHECK_COMMENTS = [
	"Girrrl, you are smokin'. That is a look.",
	'Stop it. That fit is on fire.',
	'Okay, okay, okay. Who let you leave the house looking that good?',
	"That is a whole look. I'm fanning myself over here.",
	'Now that is how you dress for it. Ten out of ten, no notes.',
	'Look at you. Serving. The gym is not ready.',
	'Yes. Yes. Yes. That fit came to win.',
	"Smokin'. The confidence in this one. Love it.",
	'Well, hello. That outfit means business.',
	"Girl. You did not have to go that hard. Glad you did."
] as const;

// ---- Gone quiet for two days -------------------------------------------------
// "Never miss twice." After two missed days in a row, Chet has a gentle word
// with the person, and lets their friends know it might be time to get in
// touch. Once per quiet stretch, in the morning. Never a guilt trip.

/** YYYY-MM-DD moved by a number of days. */
export function shiftDay(date: string, by: number): string {
	const d = new Date(`${date}T00:00:00Z`);
	d.setUTCDate(d.getUTCDate() + by);
	return d.toISOString().slice(0, 10);
}

/**
 * True on the morning after someone's second missed day in a row.
 * `covered` holds the days that count: ten minutes or more, or a rest day.
 * Only true once per quiet stretch: a third missed day doesn't set it off
 * again. Days before `startDate` (the season start) don't count as missed,
 * and nor does anything once the person has already moved today.
 */
export function goneQuiet(opts: { covered: ReadonlySet<string>; today: string; startDate: string; endDate?: string }): boolean {
	const { covered, today, startDate } = opts;
	if (opts.endDate && today > opts.endDate) return false;
	if (covered.has(today)) return false;
	const d1 = shiftDay(today, -1);
	const d2 = shiftDay(today, -2);
	const d3 = shiftDay(today, -3);
	if (d2 < startDate) return false;
	if (covered.has(d1) || covered.has(d2)) return false;
	return d3 < startDate || covered.has(d3);
}

/** When the morning message goes out, in each person's own time zone. */
export const QUIET_CHECK_TIME = '09:00';

/** To the person. Light, and pointed at today. */
export const QUIET_SELF = [
	"The comeback starts with ten minutes. Today's a good day for it.",
	'Two quiet days. It happens. Ten minutes today and you are back.',
	'Fresh start today. Ten minutes and you are on the board.',
	'Day one of the comeback. Ten minutes. I back you.',
	'Comebacks are my favourite. Ten minutes starts yours.',
	'Two days off the board. The board would love to see you. So would I.',
	'Starting again is the hard part. Ten minutes does it.',
	'Today is a great day to come back. Ten minutes will do.'
] as const;

/** To the person, when roasting is off: kind and plain. */
export const QUIET_SELF_GENTLE = [
	"The comeback starts with ten minutes. Today's a good day for it.",
	"It's been a couple of days. No stress. Ten minutes today counts.",
	'Two quiet days is fine. A short walk today would be a lovely restart.',
	'Whenever you are ready, ten minutes is all it takes.',
	'A couple of days off happens to everyone. Today is open.',
	'No rush. A gentle ten minutes today puts you back on the board.',
	'Thinking of you. A small session today would count in full.',
	"Fresh start today if you'd like one. Ten minutes does it."
] as const;

/** To the friend. Suggests getting in touch; never blames. */
export const QUIET_FRIEND = [
	(name: string) => `${name} has been quiet for two days. A call or a walk invite might do it.`,
	(name: string) => `${name} has gone quiet. Time to be the friend who rings.`,
	(name: string) => `Two quiet days from ${name}. A message from you would land better than one from me.`,
	(name: string) => `${name} hasn't logged for two days. A walk together might be just the thing.`,
	(name: string) => `No word from ${name} for two days. Might be a good moment to check in.`,
	(name: string) => `${name} has had a quiet couple of days. An invite for a walk could help.`,
	(name: string) => `It's been two days for ${name}. A quick hello goes a long way.`,
	(name: string) => `${name} is off the board for two days. You're better at this bit than I am. Give them a ring.`
] as const;

export function quietSelf(opts: { gentle: boolean; date: string }, n: number): Push {
	return { title: COACH.name, icon: COACH.icon, body: pickFrom(opts.gentle ? QUIET_SELF_GENTLE : QUIET_SELF, n), url: '/log', tag: `quiet:${opts.date}` };
}

export function quietFriend(opts: { name: string; date: string }, n: number): Push {
	return { title: COACH.name, icon: COACH.icon, body: pickFrom(QUIET_FRIEND, n)(short(opts.name, 24)), url: '/chat', tag: `quiet-friend:${opts.date}` };
}

// ---- Tough week ---------------------------------------------------------------

/**
 * True when Chet should be gentle with someone: their roast level is Off, or
 * their tough week switch is on today (their own time zone).
 */
export function isGentle(p: { roast_level?: string | null; tough_week_until?: string | null; time_zone?: string | null }, now: Date): boolean {
	if (p.roast_level === 'off') return true;
	return !!p.tough_week_until && p.tough_week_until >= localDay(now, p.time_zone || 'Australia/Melbourne');
}

/** Evening reminders during a tough week (VOICE.md: always gentle). */
export const NUDGE_TOUGH_WEEK = [
	'Easy does it this week. Ten minutes is plenty.',
	'No pressure today. A walk counts. So does rest.',
	'A gentle ten minutes, if today has room for it.',
	'Small is fine this week. A stretch counts.',
	'Only if it helps: a short walk tonight.',
	'Go easy. Ten minutes, or a rest day. Both are fine.',
	'Thinking of you. Something small counts in full.',
	'One step at a time this week. I am in your corner.'
] as const;

// ---- Special days -------------------------------------------------------------

export type Occasion = 'christmas' | 'new-year';

/** Christmas Day or New Year's Day, going by the person's own date (YYYY-MM-DD). */
export function occasionOn(date: string): Occasion | null {
	if (date.endsWith('-12-25')) return 'christmas';
	if (date.endsWith('-01-01')) return 'new-year';
	return null;
}

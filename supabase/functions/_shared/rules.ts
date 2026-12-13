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

/** Muted people and people in quiet hours get nothing. Nothing is saved up. */
export function shouldNotify(r: Recipient, now: Date): boolean {
	if (r.muted) return false;
	return !inQuietHours(now, r.time_zone || 'Australia/Melbourne', r.quiet_start, r.quiet_end);
}

const short = (name: string, max: number) => (name.length > max ? `${name.slice(0, max - 1)}…` : name);
const pickFrom = <T>(list: readonly T[], n: number): T => list[Math.abs(Math.floor(n)) % list.length];

const DOING: Record<string, string> = {
	walk: 'walking',
	run: 'running',
	yoga: 'yoga',
	weights: 'weights',
	swim: 'swimming',
	bike: 'riding'
};

/** "30 minutes of yoga", or just "30 minutes" for "other". */
export function sessionPhrase(minutes: number, type: string): string {
	const what = DOING[type];
	return what ? `${minutes} minutes of ${what}` : `${minutes} minutes`;
}

// {n} = name, {s} = "30 minutes of yoga".
export const FRIEND_LOGGED = [
	'{n} just did {s}. Your move.',
	'{n} just did {s}. Pressure? No. Information? Yes.',
	'Breaking: {n} has moved. {s}. The floor is yours.',
	"{n}'s in. {s}. Send a Fire.",
	'{n} has logged {s}. Your shoes are reportedly available.',
	'{s} for {n}. The couch is down a member.',
	'{n} just filed {s}. The board has been updated.',
	'News in: {n}, {s}. Reactions are open.'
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

const REACTION_NAMES: Record<string, string> = { fire: 'Fire', strong: 'Strong', clap: 'Clap', laugh: 'Ha' };
const POSTS: Record<string, string> = { activity: 'your session', checkin: 'your check-in', fit: 'your fit check' };

// {n} = name, {r} = the reaction, {p} = "your session".
export const REACTED = [
	'{n} sent a {r} on {p}.',
	'A {r} from {n} on {p}. Deserved.',
	'{n} saw {p} and sent a {r}.',
	'Incoming {r} from {n}, for {p}.',
	'{n} approves. One {r} on {p}.',
	'{n} has reviewed {p}. Verdict: {r}.',
	'One {r}, hand-delivered by {n}, for {p}.',
	'{n} left a {r} on {p}. The crowd goes mild. Then wild.'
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

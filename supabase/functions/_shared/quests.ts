// Coach Chet's weekly side quests (Kim's decision, 13 Dec 2026).
//
// One small, optional quest a week for the whole group, the same for
// everyone, starting each Monday of the season. Mostly won together. A quest
// earns a badge and nothing else: it never changes the weekly percentage.
//
// Rules for writing quests (docs/VOICE.md still applies to every word):
// - About showing up, never about bodies, weight or what anyone ate.
// - Never compares fitness. No "most minutes" contests.
// - No penalty and no comment for a quest that isn't finished.
// - Never asks for a fit check (those are never prompted).
//
// This file holds the list and the wording. It is shared by the app and by
// the functions that send notifications. Working out progress from the logs
// lives in the app (src/lib/core/quests.ts).

import { COACH, shiftDay, type Push } from './rules.ts';

export interface Quest {
	id: string;
	name: string;
	/** What it takes, for a group and for someone on their own. */
	task: string;
	taskSolo: string;
	/** Chet setting the quest on Monday. */
	intro: string;
	/** Chet when it's done. */
	done: string;
}

/** In the order they run. Week 1 of a season gets the first one. */
export const QUESTS: readonly Quest[] = [
	{
		id: 'photo-finish',
		name: 'Photo Finish',
		task: 'Each of you adds a photo to a session.',
		taskSolo: 'Add a photo to a session.',
		intro: 'An easy one to open. Snap a photo with a session. Any photo.',
		done: 'Photo Finish, done. Nicely done.'
	},
	{
		id: 'double-feature',
		name: 'Double Feature',
		task: 'Each of you does two sessions of 30 minutes or more.',
		taskSolo: 'Do two sessions of 30 minutes or more.',
		intro: 'Two longer ones each this week. Any kind. You have got this.',
		done: 'Double Feature, done. Two big sessions. Outstanding.'
	},
	{
		id: 'full-house',
		name: 'Full House',
		task: 'Everyone logs on the same four days.',
		taskSolo: 'Log on four days.',
		intro: 'Four days this week where everybody moves. Line them up.',
		done: 'Full House. Four days, everyone in. That is teamwork.'
	},
	{
		id: 'cheer-squad',
		name: 'Cheer Squad',
		task: "Each of you reacts to three of the others' posts.",
		taskSolo: 'Do five daily check-ins.',
		intro: 'This week the workout is applause. Three reactions each. Be generous.',
		done: 'Cheer Squad, done. That is how you back each other.'
	},
	{
		id: 'weekend-shift',
		name: 'Weekend Shift',
		task: 'Everyone logs on both Saturday and Sunday.',
		taskSolo: 'Log on both Saturday and Sunday.',
		intro: 'Weekends count too. Ten minutes each day will do it.',
		done: 'Weekend Shift, done. Saturday and Sunday, both in. Love it.'
	},
	{
		id: 'long-walk',
		name: 'The Long Walk',
		task: 'Walk for two hours between you, across the week.',
		taskSolo: 'Walk for an hour across the week.',
		intro: 'Walking minutes only this week. Add them up together. Phone calls allowed.',
		done: 'The Long Walk, done. Every minute of it. Well walked.'
	},
	{
		id: 'something-new',
		name: 'Something New',
		task: "Each of you logs a kind of session you haven't done this season.",
		taskSolo: "Log a kind of session you haven't done this season.",
		intro: 'Try one thing you have not logged yet. Badly is fine. Badly still counts.',
		done: 'Something New, done. Trying new things takes nerve. Proud.'
	},
	{
		id: 'checked-in',
		name: 'Checked In',
		task: 'Each of you does five daily check-ins.',
		taskSolo: 'Do five daily check-ins.',
		intro: 'Five check-ins each. Ten seconds a day. Easy.',
		done: 'Checked In, done. That is consistency.'
	},
	{
		id: 'early-edition',
		name: 'Early Edition',
		task: 'Everyone logs a session before 9am on the same day.',
		taskSolo: 'Log a session before 9am.',
		intro: 'One morning this week, everyone moves before nine. Pick your day.',
		done: 'Early Edition, done. Before nine. What a start to the day.'
	},
	{
		id: 'martha-week',
		name: 'Martha Week',
		task: 'Six Martha days between you.',
		taskSolo: 'Three Martha days.',
		intro: 'Six Martha days between you this week. You can do this.',
		done: 'Martha Week, done. Big effort all round.'
	},
	{
		id: 'synchronised',
		name: 'Synchronised',
		task: 'Everyone logs a session within the same hour.',
		taskSolo: 'Log two sessions on the same day.',
		intro: 'Log within the same hour as each other. Together or apart. Plan it.',
		done: 'Synchronised. Perfect timing. Great teamwork.'
	},
	{
		id: 'perfect-week',
		name: 'Perfect Week',
		task: 'Everyone hits every one of their own targets.',
		taskSolo: 'Hit every one of your targets.',
		intro: 'The big one. Everybody hits everything they set. I believe in this group.',
		done: 'Perfect Week. Every target, everyone. So proud of this group.'
	}
] as const;

/** The Monday of the week a date falls in. */
export function mondayOf(date: string): string {
	const day = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 is Sunday
	return shiftDay(date, -((day + 6) % 7));
}

/**
 * The quest for the week `today` falls in, or null outside the season.
 * Weeks are counted from the Monday of the week the season starts in.
 */
export function questForWeek(season: { start_date: string; end_date: string } | null | undefined, today: string): { quest: Quest; weekStart: string; week: number } | null {
	if (!season || today < season.start_date || today > season.end_date) return null;
	const weekStart = mondayOf(today);
	const first = mondayOf(season.start_date);
	const days = Math.round((Date.parse(`${weekStart}T00:00:00Z`) - Date.parse(`${first}T00:00:00Z`)) / 86400000);
	const week = Math.floor(days / 7);
	return { quest: QUESTS[week % QUESTS.length], weekStart, week: week + 1 };
}

/** Monday morning: Chet sets the quest. */
export function questStart(quest: Quest, opts: { solo: boolean; weekStart: string }): Push {
	return {
		title: COACH.name,
		icon: COACH.icon,
		body: `This week's side quest: ${quest.name}. ${opts.solo ? quest.taskSolo : quest.task}`,
		url: '/',
		tag: `quest:${opts.weekStart}`
	};
}

/** Sunday afternoon: Chet asks you to look over next week's goals. Changes made then start on Monday. */
export const GOALS_TIME = '17:00';
export const GOALS_REVIEW = [
	'Sunday check. Have a look at your goals for next week and set them how you want them.',
	'New week tomorrow. Are your goals still the right size for you? Two minutes to look them over.',
	'Before Monday: open your goals and make next week yours. Bigger, smaller or the same, your call.',
	'Sunday planning time. Your goals for next week are ready for a look. I back whatever you pick.'
] as const;
export function goalsReview(opts: { weekStart: string }, n: number): Push {
	return { title: COACH.name, icon: COACH.icon, body: GOALS_REVIEW[Math.abs(Math.floor(n)) % GOALS_REVIEW.length], url: '/targets', tag: `goals:${opts.weekStart}` };
}

/** First thing (when quiet hours end): Chet asks for today's energy. Taps open Home, where the plan follows. */
export const ENERGY_ASK = [
	"Morning. How's the energy today? One tap and I'll have a plan for you.",
	"Good morning. Give me your energy, 1 to 5, and I'll sort today's plan.",
	"Rise and shine. How's the tank this morning? Tap in and we'll make a plan.",
	"Morning, champ. One number for your energy and I'll do the rest."
] as const;
export function energyAsk(opts: { date: string }, n: number): Push {
	return { title: COACH.name, icon: COACH.icon, body: ENERGY_ASK[Math.abs(Math.floor(n)) % ENERGY_ASK.length], url: '/', tag: `energy:${opts.date}` };
}

/** Evening: if the day isn't logged yet, Chet asks whether it was a Martha day. No pressure either way. */
export const MARTHA_TIME = '19:30';
export const MARTHA_ASK = [
	'Evening. Was today a Martha day? Martha, half or not today, all fine. One tap to log it.',
	'Quick one before the night winds down: Martha day today? Log it either way.',
	'How did the kitchen go today? Log your Martha day, whichever way it went.',
	'End of the day. Made from scratch, half, or not today? Tap and tell me.'
] as const;
export function marthaAsk(opts: { date: string }, n: number): Push {
	return { title: COACH.name, icon: COACH.icon, body: MARTHA_ASK[Math.abs(Math.floor(n)) % MARTHA_ASK.length], url: '/log?martha', tag: `martha:${opts.date}` };
}

/** The morning a season starts. Chet opens it, in the chat and as a notification. */
export const SEASON_START = [
	(name: string, days: number) => `${name} starts today! ${days} days each, made from scratch, ten minutes at a time. I could not be prouder to be your coach. Let's go.`,
	(name: string, days: number) => `Good morning, team. ${name} is on! ${days} days each, done properly, one day at a time. I am in your corner for every single one.`
] as const;
export const SEASON_START_SOLO = (name: string, days: number) => `${name} starts today! ${days} days, made from scratch, ten minutes at a time. I am in your corner for every single one.`;

export function seasonStart(opts: { name: string; days: number; solo: boolean; startDate: string }, n: number): Push {
	const body = opts.solo ? SEASON_START_SOLO(opts.name, opts.days) : SEASON_START[Math.abs(Math.floor(n)) % SEASON_START.length](opts.name, opts.days);
	return { title: COACH.name, icon: COACH.icon, body, url: '/scores', tag: `season:${opts.startDate}` };
}

/** Someone's log finished the quest: tell the others. */
export function questDone(quest: Quest, opts: { weekStart: string }): Push {
	return { title: COACH.name, icon: COACH.icon, body: quest.done, url: '/quests', tag: `quest-done:${opts.weekStart}` };
}

// ---- Sunday recap --------------------------------------------------------------

/** When the "recap is ready" message goes out on Sunday, each person's own clock. */
export const RECAP_TIME = '19:00';

export const RECAP_READY = [
	(week: number) => `Week ${week} is nearly in the books. Your recap is ready.`,
	(week: number) => `The Week ${week} recap is up. Come and see what you did.`,
	(week: number) => `Week ${week}, nearly done. I've added it all up. Come and see.`,
	(week: number) => `The Week ${week} recap is in. Have a look at your week.`
] as const;

export function recapReady(opts: { week: number; weekStart: string }, n: number): Push {
	const line = RECAP_READY[Math.abs(Math.floor(n)) % RECAP_READY.length];
	return { title: COACH.name, icon: COACH.icon, body: line(opts.week), url: '/recap', tag: `recap:${opts.weekStart}` };
}

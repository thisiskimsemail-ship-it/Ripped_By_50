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
		intro: 'An easy one to open. Proof of movement, please. Red faces welcome.',
		done: 'Photo Finish, done. The evidence is in and it is excellent.'
	},
	{
		id: 'double-feature',
		name: 'Double Feature',
		task: 'Each of you does two sessions of 30 minutes or more.',
		taskSolo: 'Do two sessions of 30 minutes or more.',
		intro: 'Two longer ones each this week. Any kind. I will bring the popcorn.',
		done: 'Double Feature, done. Two thumbs up. I only have two.'
	},
	{
		id: 'full-house',
		name: 'Full House',
		task: 'Everyone logs on the same four days.',
		taskSolo: 'Log on four days.',
		intro: 'Four days this week where everybody moves. Coordinate. Or get lucky.',
		done: 'Full House. Four days, everyone in. That is teamwork and I am moved.'
	},
	{
		id: 'cheer-squad',
		name: 'Cheer Squad',
		task: "Each of you reacts to three of the others' posts.",
		taskSolo: 'Do five daily check-ins.',
		intro: 'This week the workout is applause. Three reactions each. Be generous.',
		done: 'Cheer Squad, done. The feed has never felt so appreciated.'
	},
	{
		id: 'weekend-shift',
		name: 'Weekend Shift',
		task: 'Everyone logs on both Saturday and Sunday.',
		taskSolo: 'Log on both Saturday and Sunday.',
		intro: 'Weekends count too. Ten minutes each day will do it.',
		done: 'Weekend Shift, done. The weekend has been informed it is not exempt.'
	},
	{
		id: 'long-walk',
		name: 'The Long Walk',
		task: 'Walk for two hours between you, across the week.',
		taskSolo: 'Walk for an hour across the week.',
		intro: 'Walking minutes only this week. Add them up together. Phone calls allowed.',
		done: 'The Long Walk, done. Somewhere a footpath is feeling very seen.'
	},
	{
		id: 'something-new',
		name: 'Something New',
		task: "Each of you logs a kind of session you haven't done this season.",
		taskSolo: "Log a kind of session you haven't done this season.",
		intro: 'Try one thing you have not logged yet. Badly is fine. Badly still counts.',
		done: 'Something New, done. Look at you, with range.'
	},
	{
		id: 'checked-in',
		name: 'Checked In',
		task: 'Each of you does five daily check-ins.',
		taskSolo: 'Do five daily check-ins.',
		intro: 'Five check-ins each. It takes ten seconds. I timed it. Twice.',
		done: 'Checked In, done. I feel very well informed.'
	},
	{
		id: 'early-edition',
		name: 'Early Edition',
		task: 'Everyone logs a session before 9am on the same day.',
		taskSolo: 'Log a session before 9am.',
		intro: 'One morning this week, everyone moves before nine. Pick your day.',
		done: 'Early Edition, done. Filed before nine. The morning never saw it coming.'
	},
	{
		id: 'martha-week',
		name: 'Martha Week',
		task: 'Six Martha days between you.',
		taskSolo: 'Three Martha days.',
		intro: 'Six Martha days between you this week. The wooden spoons are ready.',
		done: 'Martha Week, done. The chopping boards send their thanks.'
	},
	{
		id: 'synchronised',
		name: 'Synchronised',
		task: 'Everyone logs a session within the same hour.',
		taskSolo: 'Log two sessions on the same day.',
		intro: 'Log within the same hour as each other. Together or apart. Plan it.',
		done: 'Synchronised. Perfect timing. I would give it a ten.'
	},
	{
		id: 'perfect-week',
		name: 'Perfect Week',
		task: 'Everyone hits every one of their own targets.',
		taskSolo: 'Hit every one of your targets.',
		intro: 'The big one. Everybody hits everything they set. I believe in this group.',
		done: 'Perfect Week. Every target, everyone. I have no notes. Only pride.'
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

/** Someone's log finished the quest: tell the others. */
export function questDone(quest: Quest, opts: { weekStart: string }): Push {
	return { title: COACH.name, icon: COACH.icon, body: quest.done, url: '/quests', tag: `quest-done:${opts.weekStart}` };
}

// ---- Sunday recap --------------------------------------------------------------

/** When the "recap is ready" message goes out on Sunday, each person's own clock. */
export const RECAP_TIME = '19:00';

export const RECAP_READY = [
	(week: number) => `Week ${week} is nearly in the books. Your recap is ready.`,
	(week: number) => `Sunday bulletin: the Week ${week} recap is up. Worth a look.`,
	(week: number) => `Week ${week}, nearly done. I've added it all up. Come and see.`,
	(week: number) => `The Week ${week} recap is in. There are flip tiles. I'm quite proud of it.`
] as const;

export function recapReady(opts: { week: number; weekStart: string }, n: number): Push {
	const line = RECAP_READY[Math.abs(Math.floor(n)) % RECAP_READY.length];
	return { title: COACH.name, icon: COACH.icon, body: line(opts.week), url: '/recap', tag: `recap:${opts.weekStart}` };
}

/**
 * Working out side-quest progress from what's been logged this week.
 * The list of quests and their wording is in
 * supabase/functions/_shared/quests.ts (shared with the notification code).
 *
 * Every quest returns one or more "parts", each with how many you have and
 * how many you need. Per-person quests have a part for each person; shared
 * quests have a single part for the team. The quest is done when every part
 * is full. Nothing here ever compares one person with another.
 */

import { addDays, localDateOf, type LocalDate } from './dates';
import { ACTIVE_DAY_MINUTES, minutesByDay } from './streak';

export interface QuestData {
	/** Everyone in the group. */
	members: string[];
	/** The Monday this week starts on. */
	weekStart: LocalDate;
	timeZone?: string;
	/** Sessions dated in this week. */
	activities: { user_id: string; date: LocalDate; type: string; minutes: number; photo: boolean; created_at: string }[];
	/** Kinds of session each person had already logged this season before this week. */
	earlierTypes: Record<string, string[]>;
	/** Check-ins dated in this week. */
	checkIns: { user_id: string; date: LocalDate; wholeFoods: 'yes' | 'partly' | 'no' | null }[];
	/** How many reactions each person has given to other people's posts from this week. */
	reactionsGiven: Record<string, number>;
	/** Who has hit every one of their own targets this week. */
	hitAllTargets: Record<string, boolean>;
}

export interface QuestPart {
	/** A person's id, or 'team' for a shared count. */
	who: string;
	have: number;
	need: number;
}

export interface QuestProgress {
	parts: QuestPart[];
	done: boolean;
}

const cap = (have: number, need: number) => Math.min(have, need);
const finish = (parts: QuestPart[]): QuestProgress => ({
	parts: parts.map((p) => ({ ...p, have: cap(p.have, p.need) })),
	done: parts.length > 0 && parts.every((p) => p.have >= p.need)
});

/** One part per person. */
function each(d: QuestData, need: number, count: (userId: string) => number): QuestProgress {
	return finish(d.members.map((who) => ({ who, have: count(who), need })));
}
const team = (have: number, need: number): QuestProgress => finish([{ who: 'team', have, need }]);

/** The days in the week each person was active (ten minutes or more). */
function activeDays(d: QuestData, userId: string): Set<LocalDate> {
	const byDay = minutesByDay(d.activities.filter((a) => a.user_id === userId));
	return new Set([...byDay].filter(([, m]) => m >= ACTIVE_DAY_MINUTES).map(([date]) => date));
}

/** Days on which every member satisfies `test`. */
function sharedDays(d: QuestData, test: (userId: string, date: LocalDate) => boolean): number {
	let n = 0;
	for (let i = 0; i < 7; i++) {
		const date = addDays(d.weekStart, i);
		if (d.members.every((m) => test(m, date))) n++;
	}
	return n;
}

const RULES: Record<string, (d: QuestData) => QuestProgress> = {
	'photo-finish': (d) => each(d, 1, (u) => d.activities.filter((a) => a.user_id === u && a.photo).length),

	'double-feature': (d) => each(d, 2, (u) => d.activities.filter((a) => a.user_id === u && a.minutes >= 30).length),

	'full-house': (d) => {
		const active = Object.fromEntries(d.members.map((m) => [m, activeDays(d, m)]));
		return team(sharedDays(d, (u, date) => active[u].has(date)), 4);
	},

	// On your own there is nobody to cheer, so it becomes five check-ins.
	'cheer-squad': (d) => (d.members.length < 2 ? RULES['checked-in'](d) : each(d, 3, (u) => d.reactionsGiven[u] ?? 0)),

	'weekend-shift': (d) =>
		each(d, 2, (u) => {
			const active = activeDays(d, u);
			return Number(active.has(addDays(d.weekStart, 5))) + Number(active.has(addDays(d.weekStart, 6)));
		}),

	'long-walk': (d) =>
		team(
			d.activities.filter((a) => a.type === 'walk').reduce((n, a) => n + a.minutes, 0),
			60 * Math.max(1, Math.min(d.members.length, 2))
		),

	'something-new': (d) =>
		each(d, 1, (u) => {
			const before = new Set(d.earlierTypes[u] ?? []);
			return d.activities.some((a) => a.user_id === u && !before.has(a.type)) ? 1 : 0;
		}),

	'checked-in': (d) => each(d, 5, (u) => new Set(d.checkIns.filter((c) => c.user_id === u).map((c) => c.date)).size),

	// Logged before 9am, on the day it was for (a session filed late for yesterday doesn't count).
	'early-edition': (d) => {
		const early = (u: string, date: LocalDate) =>
			d.activities.some((a) => {
				if (a.user_id !== u || a.date !== date) return false;
				const at = new Date(a.created_at);
				if (localDateOf(at, d.timeZone) !== date) return false;
				const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: d.timeZone ?? 'Australia/Melbourne', hour: '2-digit', hourCycle: 'h23' }).format(at));
				return hour < 9;
			});
		return team(Math.min(1, sharedDays(d, early)), 1);
	},

	'martha-week': (d) =>
		team(
			new Set(d.checkIns.filter((c) => c.wholeFoods === 'yes').map((c) => `${c.user_id}:${c.date}`)).size,
			3 * Math.max(1, Math.min(d.members.length, 2))
		),

	// Everyone files a session inside the same sixty minutes. On your own: two sessions in one day.
	synchronised: (d) => {
		if (d.members.length < 2) {
			const perDay = new Map<LocalDate, number>();
			for (const a of d.activities) perDay.set(a.date, (perDay.get(a.date) ?? 0) + 1);
			return team([...perDay.values()].some((n) => n >= 2) ? 1 : 0, 1);
		}
		const HOUR = 60 * 60 * 1000;
		const times = d.activities.map((a) => ({ u: a.user_id, t: Date.parse(a.created_at) })).filter((x) => !Number.isNaN(x.t));
		const hit = times.some((start) =>
			d.members.every((m) => times.some((x) => x.u === m && x.t >= start.t && x.t - start.t <= HOUR))
		);
		return team(hit ? 1 : 0, 1);
	},

	'perfect-week': (d) => each(d, 1, (u) => (d.hitAllTargets[u] ? 1 : 0))
};

/** Progress on a quest, or null for a quest this version doesn't know. */
export function questProgress(questId: string, data: QuestData): QuestProgress | null {
	const rule: ((d: QuestData) => QuestProgress) | undefined = RULES[questId];
	return rule !== undefined && data.members.length ? rule(data) : null;
}

export const QUEST_IDS_WITH_RULES = Object.keys(RULES);

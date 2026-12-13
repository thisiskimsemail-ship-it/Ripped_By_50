/**
 * Anyone in the group's badges, worked out from the app's own data: the
 * logs, check-ins, reactions and comments already on this phone. Nothing
 * extra is stored. Only effort is counted, and it is all data the group
 * can already see.
 */

import { app } from './app-state.svelte.ts';
import { badgeStates, type BadgeInput, type BadgeState } from './core/badges.ts';
import { addDays, localDateOf, weekStart, type LocalDate } from './core/dates.ts';
import { logs } from './logs.svelte.ts';
import { groupTargets, questProgressFor } from './quest-data.svelte.ts';
import { inChallenge, social } from './social.svelte.ts';
import { streakFor, weekSummaryFor } from './week-data.svelte.ts';
import { QUESTS, questForWeek, type Quest } from '../../supabase/functions/_shared/quests.ts';

/** True once everything the badges are counted from has arrived. */
export const badgeDataReady = () => logs.loaded && social.loaded && groupTargets.rows.length > 0;

const hourIn = (instant: Date, zone: string) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', hourCycle: 'h23' }).format(instant));

export function badgeInputFor(userId: string, today: LocalDate): BadgeInput | null {
	if (!badgeDataReady()) return null;
	const member = app.members.find((m) => m.user_id === userId);
	const zone = (userId === app.userId ? app.profile?.time_zone : member?.profile.time_zone) || app.profile?.time_zone || 'Australia/Melbourne';
	const dog = userId === app.userId ? app.profile?.dog_name : member?.profile.dog_name;
	const acts = logs.activities.filter((a) => a.user_id === userId && a.date <= today);

	// Weeks with every target hit, from the week of the first log to this one.
	let fullWeeks = 0;
	const first = acts.reduce<LocalDate | null>((min, a) => (!min || a.date < min ? a.date : min), null);
	if (first) {
		for (let start = weekStart(first); start <= today; start = addDays(start, 7)) {
			const end = addDays(start, 6);
			if (weekSummaryFor(userId, start, end < today ? end : today).summary.hitAllTargets) fullWeeks++;
		}
	}

	return {
		bestStreak: streakFor(userId, today).best,
		sessions: acts.map((a) => {
			const at = new Date(a.created_at);
			// The hour only means something when it was logged by hand on the day itself.
			const onTheDay = a.source === 'manual' && localDateOf(at, zone) === a.date;
			return { date: a.date, minutes: a.minutes, type: a.type, hour: onTheDay ? hourIn(at, zone) : null };
		}),
		fullWeeks,
		marthaDays: new Set(logs.checkIns.filter((c) => c.user_id === userId && c.whole_foods === 'yes' && c.date <= today).map((c) => c.date)).size,
		cheers: social.reactions.filter((r) => r.user_id === userId && inChallenge(r)).length + social.comments.filter((c) => c.user_id === userId && inChallenge(c)).length,
		hasDog: !!dog?.trim()
	};
}

export function badgesFor(userId: string, today: LocalDate): BadgeState[] | null {
	const input = badgeInputFor(userId, today);
	return input ? badgeStates(input) : null;
}

export interface QuestBadge {
	quest: Quest;
	/** The week of the season it was won in, or null if not won yet. */
	wonInWeek: number | null;
}

/** One badge per side quest, won by the whole group. */
export function questBadges(today: LocalDate): QuestBadge[] {
	const won = new Map<string, number>();
	const now = questForWeek(app.season, today);
	if (now && app.season) {
		for (let start = now.weekStart, n = now.week; n >= 1; n--, start = addDays(start, -7)) {
			const q = questForWeek(app.season, start < app.season.start_date ? app.season.start_date : start);
			if (q && questProgressFor(q.quest.id, q.weekStart)?.done) won.set(q.quest.id, Math.min(won.get(q.quest.id) ?? q.week, q.week));
		}
	}
	return QUESTS.map((quest) => ({ quest, wonInWeek: won.get(quest.id) ?? null }));
}

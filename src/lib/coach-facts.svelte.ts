/**
 * The effort facts Coach Chet's AI is given about the person using this
 * phone and their group, worked out from the app's own data. Numbers and
 * fixed words only; the server checks them again and looks the names up itself.
 */

import { app } from './app-state.svelte.ts';
import { daysBetween, weekStart, type LocalDate } from './core/dates.ts';
import { ACTIVE_DAY_MINUTES } from './core/streak.ts';
import { logs } from './logs.svelte.ts';
import { groupTargets, questProgressFor } from './quest-data.svelte.ts';
import { streakFor, weekSummaryFor } from './week-data.svelte.ts';
import type { CoachFacts } from '../../supabase/functions/_shared/coach-ai.ts';
import { questForWeek } from '../../supabase/functions/_shared/quests.ts';

export function coachFactsFor(today: LocalDate): CoachFacts | null {
	const uid = app.userId;
	if (!uid || !logs.loaded || !groupTargets.rows.length) return null;
	const start = weekStart(today);
	const minutesToday = (id: string) => logs.activities.filter((a) => a.user_id === id && a.date === today).reduce((n, a) => n + a.minutes, 0);

	const mins = minutesToday(uid);
	const rest = logs.restDays.some((r) => r.user_id === uid && r.date === today);
	const week = weekSummaryFor(uid, start, today);
	const streak = streakFor(uid, today);
	const quest = questForWeek(app.season, today);
	const progress = quest ? questProgressFor(quest.quest.id, quest.weekStart) : null;
	const part = progress?.parts.find((p) => p.who === uid || p.who === 'team');

	return {
		status: mins >= ACTIVE_DAY_MINUTES ? 'done' : rest ? 'rest' : mins > 0 ? 'started' : 'waiting',
		streak: streak.current,
		best: streak.best,
		daysLeft: 6 - daysBetween(start, today),
		active: [week.summary.activeDays + week.summary.restDays, week.targets.activeDays],
		cardio: [week.summary.cardioSessions, week.targets.cardioSessions],
		weights: [week.summary.weightsSessions, week.targets.weightsSessions],
		martha: [week.summary.wholeFoodDays, week.targets.wholeFoodDays],
		percent: Math.round(week.summary.percent * 100),
		todayMinutes: mins,
		todayTypes: [...new Set(logs.activities.filter((a) => a.user_id === uid && a.date === today).map((a) => a.type))],
		quest: part ? [part.have, part.need] : null,
		questDone: progress?.done ?? false,
		friends: app.members
			.filter((m) => m.user_id !== uid)
			.map((m) => {
				const w = weekSummaryFor(m.user_id, start, today);
				return { id: m.user_id, percent: Math.round(w.summary.percent * 100), streak: w.streak, movedToday: minutesToday(m.user_id) >= ACTIVE_DAY_MINUTES };
			})
	};
}

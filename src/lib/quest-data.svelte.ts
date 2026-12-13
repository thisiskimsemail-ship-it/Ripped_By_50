/**
 * Gathers what the side-quest rules need from the app's own data: the logs,
 * check-ins, reactions and everyone's weekly targets. The rules themselves
 * (and their tests) are in core/quests.ts.
 */

import { app } from './app-state.svelte.ts';
import { addDays, localDateOf, type LocalDate } from './core/dates.ts';
import { summariseWeek } from './core/points.ts';
import { questProgress, type QuestData, type QuestProgress } from './core/quests.ts';
import { logs } from './logs.svelte.ts';
import { social } from './social.svelte.ts';
import { supabase } from './supabase.ts';
import { DEFAULT_TARGETS, targetsFor, toTargets, type TargetRow } from './targets.ts';

type Row = TargetRow & { user_id: string };

class GroupTargets {
	rows = $state<Row[]>([]);
	private loadedFor = '';

	/** Everyone's weekly targets. Group members can already see each other's. */
	async load() {
		const ids = app.members.map((m) => m.user_id);
		const key = ids.join(',');
		if (!ids.length || key === this.loadedFor) return;
		this.loadedFor = key;
		const { data } = await supabase.from('weekly_targets').select('user_id, week_start, active_days, cardio_sessions, weights_sessions, whole_food_days').in('user_id', ids);
		this.rows = data ?? [];
	}

	/** The targets someone had in force for the week containing `date`. */
	for(userId: string, date: LocalDate) {
		const row = targetsFor(this.rows.filter((r) => r.user_id === userId), date);
		return row ? toTargets(row) : DEFAULT_TARGETS;
	}
}

export const groupTargets = new GroupTargets();

/** Everything the quest rules need for the week starting on `weekStart`. */
export function questDataFor(weekStart: LocalDate): QuestData {
	const zone = app.profile?.time_zone;
	const end = addDays(weekStart, 6);
	const inWeek = (d: LocalDate) => d >= weekStart && d <= end;
	const members = app.members.map((m) => m.user_id);
	const seasonStart = app.season?.start_date ?? weekStart;

	const weekActs = logs.activities.filter((a) => inWeek(a.date));
	const earlierTypes: Record<string, string[]> = {};
	for (const a of logs.activities) {
		if (a.date >= seasonStart && a.date < weekStart) (earlierTypes[a.user_id] ??= []).push(a.type);
	}

	// Reactions given to other people's posts from this week.
	const owners = new Map<string, string>();
	for (const a of weekActs) owners.set(`activity:${a.id}`, a.user_id);
	for (const c of logs.checkIns) if (inWeek(c.date)) owners.set(`checkin:${c.user_id}:${c.date}`, c.user_id);
	for (const f of social.fitChecks) if (inWeek(localDateOf(new Date(f.created_at), zone))) owners.set(`fit:${f.id}`, f.user_id);
	const reactionsGiven: Record<string, number> = {};
	const counted = new Set<string>();
	for (const r of social.reactions) {
		const target = `${r.target_kind}:${r.target_id}`;
		const owner = owners.get(target);
		// One per post, however many kinds of reaction were tapped.
		if (!owner || owner === r.user_id || counted.has(`${r.user_id}|${target}`)) continue;
		counted.add(`${r.user_id}|${target}`);
		reactionsGiven[r.user_id] = (reactionsGiven[r.user_id] ?? 0) + 1;
	}

	const hitAllTargets: Record<string, boolean> = {};
	for (const u of members) {
		const rest = new Map(logs.restDays.filter((r) => r.user_id === u && inWeek(r.date)).map((r) => [r.date, 'rest' as const]));
		hitAllTargets[u] = summariseWeek({
			weekStart,
			targets: groupTargets.for(u, weekStart),
			activities: weekActs.filter((a) => a.user_id === u),
			checkIns: logs.checkIns.filter((c) => c.user_id === u && inWeek(c.date) && c.whole_foods).map((c) => ({ date: c.date, wholeFoods: c.whole_foods! })),
			dayStatuses: rest as never
		}).hitAllTargets;
	}

	return {
		members,
		weekStart,
		timeZone: zone,
		activities: weekActs.map((a) => ({ user_id: a.user_id, date: a.date, type: a.type, minutes: a.minutes, photo: !!a.photo_path, created_at: a.created_at })),
		earlierTypes,
		checkIns: logs.checkIns.filter((c) => inWeek(c.date)).map((c) => ({ user_id: c.user_id, date: c.date, wholeFoods: c.whole_foods })),
		reactionsGiven,
		hitAllTargets
	};
}

export function questProgressFor(questId: string, weekStart: LocalDate): QuestProgress | null {
	return questProgress(questId, questDataFor(weekStart));
}

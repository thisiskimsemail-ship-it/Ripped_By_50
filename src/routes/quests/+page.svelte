<!--
  The quest log: every week of the season so far and whether its side quest
  was finished. A week that wasn't finished is just an outline. Nobody is
  told off for it.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { app } from '#lib/app-state.svelte.ts';
	import Screen from '#lib/components/Screen.svelte';
	import { addDays, localDateOf } from '#lib/core/dates.ts';
	import { groupTargets, questProgressFor } from '#lib/quest-data.svelte.ts';
	import { questForWeek } from '../../../supabase/functions/_shared/quests.ts';

	const previewDay = import.meta.env.DEV ? page.url.searchParams.get('day') : null;
	const today = $derived(previewDay ?? localDateOf(new Date(), app.profile?.time_zone));
	const solo = $derived(app.members.length < 2);
	$effect(() => {
		if (app.members.length) void groupTargets.load();
	});

	const now = $derived(questForWeek(app.season, today));
	const weeks = $derived.by(() => {
		if (!now) return [];
		const list = [];
		// Walk back from this week to the first week of the season.
		for (let start = now.weekStart, n = now.week; n >= 1; n--, start = addDays(start, -7)) {
			const day = start < app.season!.start_date ? app.season!.start_date : start;
			const q = questForWeek(app.season, day);
			if (!q) continue;
			const progress = questProgressFor(q.quest.id, q.weekStart);
			list.push({ week: q.week, quest: q.quest, done: progress?.done ?? false, current: q.weekStart === now.weekStart });
		}
		return list;
	});
	const earned = $derived(weeks.filter((w) => w.done).length);
</script>

<Screen title="Quest log" back="/">
	<h2 class="headline">Side quests, <span class="glow">from Coach Chet.</span></h2>
	<p class="muted">One a week, every Monday. Optional, and mostly won together. A finished quest earns a badge. <a href="/badges">See all your badges</a>.</p>

	{#if !now}
		<div class="panel">
			<p>Quests start with the season. The first one arrives on the first Monday.</p>
		</div>
	{:else}
		<p class="label tally">{earned} {earned === 1 ? 'badge' : 'badges'} so far</p>
		<ul>
			{#each weeks as w (w.week)}
				<li class="panel" class:done={w.done} class:open={!w.done && !w.current}>
					<span class="badge" aria-hidden="true">
						<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"
							>{#if w.done}<path d="M5 12.5l4.5 4.5L19 7.5" />{:else}<circle cx="12" cy="12" r="1.5" />{/if}</svg
						>
					</span>
					<div>
						<span class="label">Week {w.week}{w.current ? ' · On now' : ''}</span>
						<h3>{w.quest.name}</h3>
						<p>{solo ? w.quest.taskSolo : w.quest.task}</p>
					</div>
					<span class="label state">{w.done ? 'Done' : w.current ? 'Open' : ''}</span>
				</li>
			{/each}
		</ul>
	{/if}
</Screen>

<style>
	.headline {
		margin: 0;
	}
	.muted {
		margin: 0;
		color: var(--muted);
	}
	.muted a {
		color: var(--cyan);
	}
	.tally {
		margin: 4px 0 0;
		color: var(--yellow);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	li {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 12px;
	}
	li.open {
		border-style: dashed;
		background: none;
	}
	li.open h3,
	li.open p {
		color: var(--muted);
	}
	.badge {
		width: 44px;
		height: 44px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		border: 2px dashed var(--muted);
		color: var(--muted);
	}
	.done .badge {
		border: 2px solid var(--yellow);
		color: var(--bg);
		background: var(--yellow);
		box-shadow: var(--glow-yellow);
	}
	h3 {
		margin: 2px 0;
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 1.0625rem;
		text-transform: uppercase;
	}
	p {
		margin: 0;
		font-size: 0.9375rem;
	}
	.state {
		color: var(--cyan);
	}
	.done .state {
		color: var(--yellow);
	}
</style>

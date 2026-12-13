<!--
  The badge shelf. Each levelled badge shows its level and a bar to the next
  one. Side quest badges are won by the whole group. You can look at a
  friend's shelf too: it is all effort the group can already see. No
  rankings, and nothing is said about a badge that isn't earned.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { app } from '#lib/app-state.svelte.ts';
	import { badgesFor, questBadges } from '#lib/badge-data.svelte.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import BadgeArt from '#lib/components/BadgeArt.svelte';
	import Screen from '#lib/components/Screen.svelte';
	import { localDateOf } from '#lib/core/dates.ts';
	import { groupTargets } from '#lib/quest-data.svelte.ts';
	import { countText, LEVEL_NAMES } from '../../../supabase/functions/_shared/badges.ts';

	const previewDay = import.meta.env.DEV ? page.url.searchParams.get('day') : null;
	const today = $derived(previewDay ?? localDateOf(new Date(), app.profile?.time_zone));
	$effect(() => {
		if (app.members.length) void groupTargets.load();
	});

	const asked = $derived(page.url.searchParams.get('who'));
	const who = $derived(app.members.find((m) => m.user_id === asked)?.user_id ?? app.userId ?? '');
	const mine = $derived(who === app.userId);
	const name = $derived(app.members.find((m) => m.user_id === who)?.profile.display_name || 'Someone');
	const badges = $derived(who ? badgesFor(who, today) : null);
	const quests = $derived(questBadges(today));
	const levels = $derived(badges?.reduce((n, b) => n + b.level, 0) ?? 0);
	const wonQuests = $derived(quests.filter((q) => q.wonInWeek !== null).length);
	const solo = $derived(app.members.length < 2);
</script>

<Screen title="Badges" back={mine ? '/welcome' : '/group'}>
	<h2 class="headline">{mine ? 'Your' : `${name}'s`} <span class="glow">badges.</span></h2>
	<p class="muted">Every one is for showing up. Three levels each, and the bar shows how far to the next.</p>

	{#if app.members.length > 1}
		<nav class="people" aria-label="Whose badges">
			{#each app.members as m (m.user_id)}
				<a href={m.user_id === app.userId ? '/badges' : `/badges?who=${m.user_id}`} class:on={m.user_id === who} aria-current={m.user_id === who ? 'page' : undefined}>
					<Avatar name={m.profile.display_name} path={m.profile.photo_path} size={28} />
					<span class="label">{m.user_id === app.userId ? 'You' : m.profile.display_name}</span>
				</a>
			{/each}
		</nav>
	{/if}

	{#if !badges}
		<div class="panel"><p class="muted">Counting them up…</p></div>
	{:else}
		<p class="label tally">{levels} {levels === 1 ? 'level' : 'levels'} so far</p>
		<ul class="shelf">
			{#each badges as b (b.def.id)}
				<li class="panel" class:earned={b.level > 0}>
					<BadgeArt id={b.def.id} level={b.level} size={84} />
					<h3>{b.def.name}</h3>
					<span class="label level l{b.level}">{b.level ? LEVEL_NAMES[b.level] : 'Not yet'}</span>
					{#if b.next !== null}
						<span class="bar" role="progressbar" aria-label={`${b.def.name}: ${b.count} of ${b.next}`} aria-valuenow={b.count} aria-valuemin={0} aria-valuemax={b.next}>
							<span class="l{b.level + 1}" style="width: {b.progress * 100}%"></span>
						</span>
						<span class="count">{b.count} of {countText(b.def, b.next)}</span>
					{:else}
						<span class="count top">Top level · {countText(b.def, b.count)}</span>
					{/if}
					<p class="how">{b.def.how}</p>
				</li>
			{/each}
		</ul>

		<h2 class="label section">Side quests · {solo ? 'won by you' : 'won together'}</h2>
		<p class="label tally">{wonQuests} of {quests.length}</p>
		<ul class="quests">
			{#each quests as q (q.quest.id)}
				<li class:earned={q.wonInWeek !== null}>
					<BadgeArt id={q.quest.id} quest level={q.wonInWeek !== null ? 1 : 0} size={64} />
					<span class="qname">{q.quest.name}</span>
					<span class="label">{q.wonInWeek !== null ? `Week ${q.wonInWeek}` : 'Not yet'}</span>
				</li>
			{/each}
		</ul>
		<a class="label link" href="/quests">Quest log</a>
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
	.people {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}
	.people a {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: var(--tap);
		padding: 0 14px 0 8px;
		border: 1px solid var(--line);
		border-radius: 999px;
		text-decoration: none;
	}
	.people a.on {
		border-color: var(--cyan);
		box-shadow: var(--glow-cyan);
	}
	.people a.on .label {
		color: var(--cyan);
	}
	.tally {
		margin: 0;
		color: var(--yellow);
	}
	.shelf {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.shelf li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		padding: 14px 12px;
		text-align: center;
	}
	h3 {
		margin: 4px 0 0;
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 1.0625rem;
		line-height: 1.1;
		text-transform: uppercase;
		color: var(--muted);
	}
	.earned h3 {
		color: var(--text);
	}
	.level.l1 {
		color: var(--cyan);
	}
	.level.l2 {
		color: var(--pink);
	}
	.level.l3 {
		color: var(--yellow);
	}
	.bar {
		width: 100%;
		height: 8px;
		margin-top: 4px;
		border-radius: 4px;
		background: var(--board);
		border: 1px solid var(--line);
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		background: var(--cyan);
	}
	.bar .l2 {
		background: var(--pink);
	}
	.bar .l3 {
		background: var(--yellow);
	}
	.count {
		font-family: var(--font-digits);
		font-weight: 700;
		font-size: 1rem;
		letter-spacing: 0.5px;
	}
	.count.top {
		color: var(--yellow);
	}
	.how {
		margin: 0;
		font-size: 0.8125rem;
		line-height: 1.3;
		color: var(--muted);
	}
	.section {
		margin: 12px 0 0;
		color: var(--cyan);
	}
	.quests {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 16px 8px;
	}
	.quests li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		text-align: center;
	}
	.qname {
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.9375rem;
		letter-spacing: 0.5px;
		line-height: 1.15;
		text-transform: uppercase;
		color: var(--muted);
	}
	.earned .qname {
		color: var(--text);
	}
	.link {
		align-self: center;
		min-height: var(--tap);
		display: flex;
		align-items: center;
		color: var(--cyan);
		text-decoration: none;
	}
</style>

<!--
  Home. Real group, season and people; logging arrives in the next step, so
  the streak and board show their starting state until then.
-->
<script lang="ts">
	import { app } from '#lib/app-state.svelte.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Banner from '#lib/components/Banner.svelte';
	import FlipNumber from '#lib/components/FlipNumber.svelte';
	import NeonButton from '#lib/components/NeonButton.svelte';
	import Stripes from '#lib/components/Stripes.svelte';
	import Ticker from '#lib/components/Ticker.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import { daysBetween, localDateOf } from '#lib/core/dates.ts';

	const today = $derived(localDateOf(new Date(), app.profile?.time_zone));
	const season = $derived(app.season);
	const seasonLabel = $derived.by(() => {
		if (!season) return '';
		const d = daysBetween(season.start_date, today);
		if (d < 0) return `${season.name} · starts in ${-d} ${d === -1 ? 'day' : 'days'}`;
		if (today > season.end_date) return `${season.name} · finished`;
		return `${season.name} · Wk ${Math.floor(d / 7) + 1}`;
	});

	const streak = 0;
	const teamDays = 0;
	const goal = $derived(season?.team_goal_days ?? 0);
	const others = $derived(app.members.filter((m) => m.user_id !== app.userId));
</script>

<header class="top">
	<Wordmark />
	<a class="label season" href="/group">{seasonLabel}</a>
</header>
<Stripes />
<Ticker
	items={[
		others.length ? `${app.group?.name} assembled` : 'Group of one. Invite someone',
		'Logging arrives shortly',
		'The couch has been placed on notice'
	]}
/>

<main>
	<Banner path={app.group?.banner_path ?? null} />

	<section class="streak">
		<span class="label">Your streak</span>
		<FlipNumber value={streak} size={96} label="days straight" />
		<span class="label">Days straight</span>
	</section>

	<section class="panel">
		<h2 class="label">Today's board</h2>
		<ul>
			{#each app.members as m (m.user_id)}
				<li>
					<Avatar name={m.profile.display_name} path={m.profile.photo_path} size={36} />
					<span class="who">{m.user_id === app.userId ? 'You' : m.profile.display_name}</span>
					<span class="tag">Not yet</span>
				</li>
			{/each}
		</ul>
		{#if !others.length}
			<a class="text-button" href="/group">Invite a friend</a>
		{/if}
	</section>

	{#if season}
		<section class="panel">
			<div class="goal-head">
				<h2 class="label">Team goal</h2>
				<span class="label">{teamDays} / {goal} active days</span>
			</div>
			<div class="bar" role="progressbar" aria-valuenow={teamDays} aria-valuemin={0} aria-valuemax={goal}>
				<span style="width: {goal ? Math.min(100, (teamDays / goal) * 100) : 0}%"></span>
			</div>
		</section>
	{/if}

	<nav class="links">
		<a class="text-button" href="/targets">Targets</a>
		<a class="text-button" href="/group">Group</a>
		<a class="text-button" href="/welcome">Profile</a>
	</nav>

	<div class="cta">
		<NeonButton disabled>Log a session</NeonButton>
	</div>
</main>

<style>
	.top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		padding: 20px 20px 12px;
	}
	.season {
		text-decoration: none;
		text-align: right;
	}
	main {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 20px;
		padding: 20px 20px 24px;
	}
	.streak {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
	}
	.panel h2 {
		margin: 0;
	}
	ul {
		list-style: none;
		margin: 12px 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	li {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.who {
		flex: 1;
		font-weight: 600;
	}
	.tag {
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.75rem;
		letter-spacing: 1.5px;
		text-transform: uppercase;
		color: var(--muted);
		border: 1px solid var(--line);
		border-radius: var(--radius-tag);
		padding: 2px 8px;
	}
	.goal-head {
		display: flex;
		justify-content: space-between;
	}
	.bar {
		margin-top: 10px;
		height: 12px;
		background: var(--board);
		border-radius: 999px;
		overflow: hidden;
		border: 1px solid var(--line);
	}
	.bar span {
		display: block;
		height: 100%;
		background: var(--cyan);
		box-shadow: 0 0 10px rgba(34, 225, 255, 0.6);
	}
	.links {
		display: flex;
		justify-content: space-around;
	}
	.cta {
		margin-top: auto;
	}
</style>

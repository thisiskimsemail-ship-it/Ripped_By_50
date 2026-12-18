<!--
  Coach Chet's routines (Kim, 19 Dec 2026). Thirty simple sessions, grouped
  by kind, each one opening to its steps. Home links to one by its id
  (/routines#lamp-posts), which opens it. The safety note sits at the top.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import Screen from '#lib/components/Screen.svelte';
	import { ROUTINES, SAFETY, type RoutineKind } from '#lib/routines.ts';

	const GROUPS: { kind: RoutineKind; title: string; blurb: string }[] = [
		{ kind: 'cardio', title: 'Cardio', blurb: 'Thirty minutes or more: walking, jogging, swimming or the rower. Each one ticks off a cardio session.' },
		{ kind: 'weights', title: 'Weights', blurb: 'Thirty minutes at home: dumbbells, the boxing bag or the pull-up bar.' },
		{ kind: 'gentle', title: 'Gentle', blurb: 'Ten to fifteen minutes for a flat day. Still counts. Always counts.' }
	];
	let open = $state('');

	onMount(() => {
		open = decodeURIComponent(location.hash.slice(1));
		if (open) setTimeout(() => document.getElementById(open)?.scrollIntoView({ block: 'start' }), 50);
	});
</script>

<Screen title="Routines" back="/">
	<div class="intro">
		<a class="chet-link" href="/chet" aria-label="Meet Chet"><img src={COACH_PHOTO} alt="" width="56" height="56" /></a>
		<p>Pick one, press go. No gym needed, just the kit you already have. The best routine is the one you actually do, ideally before the couch notices.</p>
	</div>
	<p class="safety panel"><strong class="label">Go easy</strong> {SAFETY}</p>

	{#each GROUPS as g (g.kind)}
		<section>
			<h2 class="label">{g.title}</h2>
			<p class="muted">{g.blurb}</p>
			{#each ROUTINES.filter((r) => r.kind === g.kind) as r (r.id)}
				<details id={r.id} class="panel" open={open === r.id}>
					<summary>
						<span class="name">{r.name}</span>
						<span class="label">{r.minutes} min · {r.logAs}</span>
					</summary>
					<p class="pitch"><span class="label">{COACH_NAME}</span> {r.pitch}</p>
					<p class="kit"><span class="label">You need</span> {r.kit}</p>
					<ol>
						{#each r.steps as step, i (i)}<li>{step}</li>{/each}
					</ol>
					<a class="log" href={`/log?type=${r.logAs.toLowerCase()}&minutes=${r.minutes}`}>Done it? Log it</a>
				</details>
			{/each}
		</section>
	{/each}
</Screen>

<style>
	.intro {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.intro img {
		flex: none;
		border-radius: 50%;
		object-fit: cover;
		box-shadow: 0 0 0 2px var(--pink);
	}
	.intro p {
		margin: 0;
	}
	.safety {
		margin: 14px 0 0;
		font-size: 0.9375rem;
	}
	.safety strong {
		color: var(--yellow);
		margin-right: 6px;
	}
	section {
		margin-top: 22px;
	}
	h2 {
		margin: 0;
		color: var(--pink);
		font-size: 1rem;
	}
	section > .muted {
		margin: 4px 0 10px;
	}
	details {
		margin-bottom: 8px;
		scroll-margin-top: 88px;
	}
	summary {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 10px;
		min-height: var(--tap);
		margin: -6px 0;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.name {
		font-family: var(--font-head);
		text-transform: uppercase;
	}
	details[open] summary .name {
		color: var(--cyan);
	}
	.pitch .label,
	.kit .label {
		margin-right: 6px;
		color: var(--cyan);
	}
	.pitch,
	.kit {
		margin: 6px 0;
	}
	ol {
		margin: 8px 0;
		padding-left: 22px;
		display: grid;
		gap: 6px;
	}
	.log {
		display: inline-block;
		margin-top: 4px;
		color: var(--pink);
		font-family: var(--font-label);
		font-weight: 700;
		letter-spacing: 1px;
		text-transform: uppercase;
	}
</style>

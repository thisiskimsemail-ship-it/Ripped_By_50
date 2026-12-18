<!--
  Chet's Kitchen (Kim, 19 Dec 2026): simple from-scratch recipes, grouped by
  course, each opening to ingredients and steps. Chet's Martha day comments
  name a recipe from here. A link like /kitchen#dal opens that recipe.
  Encouragement to cook only: nothing about calories, nutrition or what
  anyone ate.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import Screen from '#lib/components/Screen.svelte';
	import { COURSES, RECIPES } from '../../../supabase/functions/_shared/kitchen.ts';

	let open = $state('');
	let find = $state('');
	const shown = $derived.by(() => {
		const q = find.trim().toLowerCase();
		if (!q) return RECIPES;
		return RECIPES.filter((r) => `${r.name} ${r.ingredients.join(' ')}`.toLowerCase().includes(q));
	});

	onMount(() => {
		open = decodeURIComponent(location.hash.slice(1));
		if (open) setTimeout(() => document.getElementById(open)?.scrollIntoView({ block: 'start' }), 50);
	});
</script>

<Screen title="Chet's Kitchen" back="/">
	<div class="intro">
		<a class="chet-link" href="/chet" aria-label="Meet Chet"><img src={COACH_PHOTO} alt="" width="56" height="56" /></a>
		<p>Made from scratch, done properly, with a bit of care. That is the Martha way, and it is my way too. Pick one and give it a go.</p>
	</div>
	<input class="input find" type="search" bind:value={find} placeholder="Find a recipe or ingredient…" aria-label="Find a recipe or ingredient" />

	{#each COURSES as course (course)}
		{@const list = shown.filter((r) => r.course === course)}
		{#if list.length}
			<section>
				<h2 class="label">{course}</h2>
				{#each list as r (r.id)}
					<details id={r.id} class="panel" open={open === r.id}>
						<summary>
							<span class="name">{r.name}</span>
							<span class="label">{r.time}</span>
						</summary>
						<p class="blurb"><span class="label">{COACH_NAME}</span> {r.blurb}</p>
						<p class="label serves">Serves {r.serves}</p>
						<h3 class="label">You need</h3>
						<ul>
							{#each r.ingredients as item, i (i)}<li>{item}</li>{/each}
						</ul>
						<h3 class="label">Method</h3>
						<ol>
							{#each r.steps as step, i (i)}<li>{step}</li>{/each}
						</ol>
						<a class="log" href="/log?martha">Cooked it? Log a Martha day</a>
					</details>
				{/each}
			</section>
		{/if}
	{/each}
	{#if !shown.length}<p class="muted">Nothing with that in it yet. Try another word.</p>{/if}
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
		box-shadow: 0 0 0 2px var(--yellow);
	}
	.intro p {
		margin: 0;
	}
	.find {
		width: 100%;
		margin-top: 14px;
	}
	section {
		margin-top: 22px;
	}
	h2 {
		margin: 0 0 10px;
		color: var(--yellow);
		font-size: 1rem;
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
		color: var(--yellow);
	}
	.blurb .label {
		margin-right: 6px;
		color: var(--cyan);
	}
	.blurb {
		margin: 6px 0;
	}
	.serves {
		margin: 4px 0 10px;
	}
	h3 {
		margin: 12px 0 4px;
		color: var(--cyan);
	}
	ul,
	ol {
		margin: 0;
		padding-left: 22px;
		display: grid;
		gap: 5px;
	}
	.log {
		display: inline-block;
		margin-top: 12px;
		color: var(--pink);
		font-family: var(--font-label);
		font-weight: 700;
		letter-spacing: 1px;
		text-transform: uppercase;
	}
</style>

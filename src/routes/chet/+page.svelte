<!--
  Meet Chet: Coach Chet's backstory (Kim, 19 Dec 2026), with links to his
  routines and his kitchen. Opened by tapping his picture on Home, or from Me.
  Chet is an original character; nothing here refers to a real person.
-->
<script lang="ts">
	import { COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import Screen from '#lib/components/Screen.svelte';
	import { STORY } from '../../../supabase/functions/_shared/chet-story.ts';
	import { COURSES, RECIPES } from '../../../supabase/functions/_shared/kitchen.ts';
	import { ROUTINES, type RoutineKind } from '#lib/routines.ts';

	const KINDS: { kind: RoutineKind; title: string }[] = [
		{ kind: 'cardio', title: 'Cardio' },
		{ kind: 'weights', title: 'Weights' },
		{ kind: 'gentle', title: 'Gentle' }
	];
</script>

<Screen title="Meet Chet" back="/">
	<div class="hero">
		<img src={COACH_PHOTO} alt={COACH_NAME} width="320" height="320" />
		<h2 class="headline">Chet <span class="glow">Flexley.</span></h2>
		<p class="label">Coach · Disco veteran · Bread baker</p>
	</div>

	{#each STORY as part, i (i)}
		<section>
			<h3 class="label">{part.title}</h3>
			<p>{part.text}</p>
		</section>
	{/each}

	<section class="list panel">
		<div class="row-head">
			<h3 class="label">Chet's routines</h3>
			<a class="label link" href="/routines">All routines</a>
		</div>
		{#each KINDS as k (k.kind)}
			<h4 class="label">{k.title}</h4>
			<ul>
				{#each ROUTINES.filter((r) => r.kind === k.kind) as r (r.id)}
					<li><a href={`/routines#${r.id}`}>{r.name}</a> <span class="label">{r.minutes} min</span></li>
				{/each}
			</ul>
		{/each}
	</section>

	<section class="list panel">
		<div class="row-head">
			<h3 class="label">Chet's Kitchen</h3>
			<a class="label link" href="/kitchen">All recipes</a>
		</div>
		{#each COURSES as course (course)}
			<h4 class="label">{course}</h4>
			<ul>
				{#each RECIPES.filter((r) => r.course === course) as r (r.id)}
					<li><a href={`/kitchen#${r.id}`}>{r.name}</a> <span class="label">{r.time}</span></li>
				{/each}
			</ul>
		{/each}
	</section>
</Screen>

<style>
	.hero {
		text-align: center;
	}
	.hero img {
		width: 100%;
		height: auto;
		max-width: 320px;
		aspect-ratio: 1;
		object-fit: cover;
		border-radius: var(--radius-panel);
		box-shadow: 0 0 0 2px var(--pink), 0 0 28px rgba(255, 46, 136, 0.45);
	}
	.hero h2 {
		margin: 16px 0 4px;
	}
	.hero .label {
		margin: 0;
		color: var(--cyan);
	}
	section {
		margin-top: 22px;
	}
	h3 {
		margin: 0 0 6px;
		color: var(--pink);
		font-size: 1rem;
	}
	section p {
		margin: 0;
		line-height: 1.5;
	}
	.list {
		margin-top: 26px;
	}
	.row-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 10px;
	}
	.row-head h3 {
		margin: 0;
	}
	.link {
		text-decoration: none;
		color: var(--yellow);
	}
	h4 {
		margin: 16px 0 6px;
		color: var(--cyan);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 2px;
	}
	li {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 10px;
		min-height: 36px;
	}
	li a {
		color: var(--text);
		font-weight: 600;
		text-decoration: none;
	}
	li .label {
		flex: none;
		color: var(--muted);
	}
</style>

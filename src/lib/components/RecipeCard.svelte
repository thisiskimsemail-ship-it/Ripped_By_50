<!--
  Chet's recipe of the day, on Home (Kim, 19 Dec 2026). Tapping it opens the
  recipe in Chet's Kitchen; "Chet's Kitchen" opens the whole Kitchen.
-->
<script lang="ts">
	import { COACH_NAME } from '#lib/coach.ts';
	import { recipeOfDay } from '../../../supabase/functions/_shared/kitchen.ts';

	let { date }: { date: string } = $props();
	const recipe = $derived(recipeOfDay(date));
</script>

<section class="panel recipe">
	<div class="row-head">
		<h2 class="label">Recipe of the day</h2>
		<a class="label link" href="/kitchen">Chet's Kitchen</a>
	</div>
	<a class="pick" href={`/kitchen#${recipe.id}`}>
		<strong>{recipe.name}</strong>
		<span class="label">{recipe.course} · {recipe.time}</span>
		<span class="blurb"><span class="label">{COACH_NAME}</span> {recipe.blurb}</span>
	</a>
</section>

<style>
	.row-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 10px;
	}
	h2 {
		margin: 0;
	}
	.link {
		text-decoration: none;
		color: var(--yellow);
	}
	.pick {
		display: grid;
		gap: 4px;
		margin-top: 10px;
		color: var(--text);
		text-decoration: none;
	}
	strong {
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 1.25rem;
		text-transform: uppercase;
		color: var(--yellow);
	}
	.blurb .label {
		margin-right: 6px;
		color: var(--cyan);
	}
</style>

<!--
  The morning check-in on Home. Before you've given today's energy, Coach Chet
  asks for it (one tap, 1 to 5). After, he gives his plan for the day from
  what's left of this week's goals, and a generous word. Martha day is logged
  later, from the Log screen, once the day's cooking is done.
-->
<script lang="ts">
	import EmojiText from '#lib/components/EmojiText.svelte';
	import { COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import { morningCheer, morningPlan, planNeed, type MorningFacts } from '#lib/morning.ts';
	import { routineFor } from '#lib/routines.ts';

	let {
		energy,
		facts,
		morning,
		onpick
	}: {
		energy: number | null;
		facts: Omit<MorningFacts, 'energy'>;
		/** Before midday: "Morning." */
		morning: boolean;
		onpick: (n: number) => void;
	} = $props();

	let changing = $state(false);
	const asking = $derived(energy === null || changing);
	const plan = $derived(energy === null ? '' : morningPlan({ ...facts, energy }));
	const cheer = $derived(energy === null ? '' : morningCheer({ energy, date: facts.date }));
	// One of Chet's routines that fits today's plan and energy.
	const routine = $derived.by(() => {
		if (energy === null) return null;
		const need = planNeed({ ...facts, energy });
		return need ? routineFor({ energy, need, gentle: facts.gentle, date: facts.date }) : null;
	});

	function pick(n: number) {
		changing = false;
		onpick(n);
	}
</script>

<section class="morning" aria-label={`${COACH_NAME}'s plan for today`}>
	<div class="head">
		<a href="/chet" aria-label={`Meet ${COACH_NAME}`}><img src={COACH_PHOTO} alt="" width="56" height="56" /></a>
		<div>
			<h2 class="label">{COACH_NAME}</h2>
			{#if asking}
				<p class="ask">{morning ? "Morning. How's the energy?" : "Quick one. How's the energy today?"}</p>
			{:else}
				<p class="plan">{plan}</p>
			{/if}
		</div>
	</div>

	{#if asking}
		<div class="scale" role="radiogroup" aria-label="Energy today, 1 to 5">
			{#each [1, 2, 3, 4, 5] as n (n)}
				<button type="button" role="radio" aria-checked={energy === n} class:on={energy === n} onclick={() => pick(n)}>{n}</button>
			{/each}
		</div>
		<div class="ends label"><span>Flat</span><span>Flying</span></div>
	{:else}
		{#if routine}
			<a class="routine" href={`/routines#${routine.id}`}>
				<span class="label">Try {COACH_NAME}'s</span>
				<strong>{routine.name}</strong>
				<span class="label">{routine.minutes} min · log as {routine.logAs}</span>
			</a>
		{/if}
		<p class="cheer"><EmojiText text={cheer} /></p>
		<div class="foot">
			<span class="label">Energy {energy}/5</span>
			<button type="button" class="text-button" onclick={() => (changing = true)}>Change</button>
		</div>
	{/if}
</section>

<style>
	a[href='/chet'] {
		flex: none;
		display: block;
		line-height: 0;
		border-radius: 50%;
	}
	.morning {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 14px;
		border: 1px solid var(--line);
		border-left: 3px solid var(--yellow);
		background: var(--panel);
		animation: rise 360ms ease-out;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	img {
		flex: none;
		width: 56px;
		height: 56px;
		border-radius: 50%;
		object-fit: cover;
		border: 2px solid var(--cyan);
		box-shadow: var(--glow-cyan);
	}
	h2 {
		margin: 0 0 2px;
		color: var(--yellow);
	}
	p {
		margin: 0;
		font-weight: 600;
	}
	.ask {
		font-family: var(--font-head);
		font-size: 1.125rem;
	}
	.cheer {
		color: var(--cyan);
	}
	.routine {
		display: grid;
		gap: 2px;
		padding: 10px 12px;
		border: 1px solid var(--pink);
		border-radius: var(--radius-tag);
		background: var(--board);
		color: var(--text);
		text-decoration: none;
		box-shadow: var(--glow-pink);
	}
	.routine strong {
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 1.125rem;
		text-transform: uppercase;
	}
	.routine .label:first-child {
		color: var(--pink);
	}
	.scale {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 8px;
	}
	.scale button {
		height: 52px;
		border-radius: var(--radius-panel);
		border: 1px solid var(--line);
		background: var(--bg);
		color: var(--text);
		font-family: var(--font-digits);
		font-weight: 800;
		font-size: 1.625rem;
		cursor: pointer;
	}
	.scale button.on {
		background: var(--cyan);
		border-color: var(--cyan);
		color: var(--bg);
		box-shadow: var(--glow-cyan);
	}
	.ends,
	.foot {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.foot .text-button {
		min-height: 0;
		padding: 0;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.morning {
			animation: none;
		}
	}
</style>

<!--
  The moment a badge level is earned: the badge pops in, confetti falls and
  Coach Chet says a line. With Reduce Motion on there is no pop, confetti or
  bob. In a tough week there is no confetti and Chet's line is the quiet one.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import { BADGE_UNLOCK_GENTLE, BADGE_UNLOCK_LINES, badgeDef, countText, LEVEL_NAMES, type BadgeId } from '../../../supabase/functions/_shared/badges.ts';
	import BadgeArt from './BadgeArt.svelte';
	import Confetti from './Confetti.svelte';
	import NeonButton from './NeonButton.svelte';
	import Stripes from './Stripes.svelte';

	let { id, level, gentle, quiet = false, more = 0, onclose }: { id: BadgeId; level: number; gentle: boolean; quiet?: boolean; more?: number; onclose: () => void } = $props();

	const def = $derived(badgeDef(id)!);
	const count = $derived(countText(def, def.levels[level - 1]));
	const line = $derived(
		gentle ? BADGE_UNLOCK_GENTLE({ name: def.name, count }) : BADGE_UNLOCK_LINES[(def.name.length + level) % BADGE_UNLOCK_LINES.length]({ name: def.name, count, top: level === 3 })
	);
	let dialog = $state<HTMLDialogElement>();

	onMount(() => {
		dialog?.showModal();
		try {
			navigator.vibrate?.([50, 40, 80]);
		} catch {
			// Not every phone can buzz. Fine.
		}
	});
</script>

<dialog bind:this={dialog} {onclose} aria-label={`Badge unlocked: ${def.name}, ${LEVEL_NAMES[level]}`}>
	{#if !quiet}<Confetti big={level === 3} />{/if}
	<Stripes />
	<div class="inner">
		<p class="kicker">Badge unlocked</p>
		<BadgeArt {id} {level} size={176} pop />
		<h1>{def.name}</h1>
		<p class="label level l{level}">{LEVEL_NAMES[level]} · {count}</p>

		<img class="chet" src={COACH_PHOTO} alt={COACH_NAME} width="96" height="96" />
		<p class="bubble">{line}</p>
		<p class="label who">{COACH_NAME}</p>

		<div class="buttons">
			<NeonButton type="button" onclick={() => dialog?.close()}>{more ? 'Next one' : 'Back to it'}</NeonButton>
			{#if !more}<a class="text-button" href="/badges">See your badges</a>{/if}
		</div>
	</div>
</dialog>

<style>
	dialog {
		width: 100vw;
		max-width: 480px;
		height: 100dvh;
		max-height: none;
		margin: 0 auto;
		padding: 0;
		border: 0;
		background: var(--bg);
		color: var(--text);
		overflow-y: auto;
	}
	dialog::backdrop {
		background: var(--bg);
	}
	.inner {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		padding: 32px 24px 28px;
		text-align: center;
	}
	.kicker {
		margin: 0 0 8px;
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.9375rem;
		letter-spacing: 4px;
		text-transform: uppercase;
		color: var(--pink);
		text-shadow: var(--glow-pink);
	}
	h1 {
		margin: 4px 0 0;
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 1.875rem;
		line-height: 1.1;
		text-transform: uppercase;
	}
	.level {
		margin: 0;
		font-size: 1rem;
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
	.chet {
		margin-top: 10px;
		width: 96px;
		height: 96px;
		border-radius: 50%;
		object-fit: cover;
		box-shadow: 0 0 0 3px var(--pink), 0 0 24px rgba(255, 46, 136, 0.55);
		animation: bob 2.4s ease-in-out infinite;
	}
	@keyframes bob {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-6px);
		}
	}
	.bubble {
		margin: 0;
		max-width: 320px;
		padding: 12px 14px;
		border: 1px solid var(--cyan);
		border-radius: 14px;
		background: var(--panel);
		font-size: 1.0625rem;
		line-height: 1.35;
	}
	.who {
		margin: 0;
		color: var(--cyan);
	}
	.buttons {
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		margin-top: 8px;
	}
	.buttons a {
		display: flex;
		align-items: center;
		text-decoration: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.chet {
			animation: none;
		}
	}
</style>

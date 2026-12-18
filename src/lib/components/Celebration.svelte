<!--
  The milestone screen (7, 14, 30, 50, 100 days): confetti, a big flip tile
  and Coach Chet with one line that is both dry and warm. DESIGN.md §7.
  With Reduce Motion on there is no confetti, flip or bob: just the result.
-->
<script lang="ts">
	import EmojiText from '#lib/components/EmojiText.svelte';
	import { onMount, untrack } from 'svelte';
	import { celebrationLine, COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import Confetti from './Confetti.svelte';
	import FlipNumber from './FlipNumber.svelte';
	import NeonButton from './NeonButton.svelte';
	import Stripes from './Stripes.svelte';

	let {
		days,
		gentle,
		friends,
		quiet = false,
		ontell,
		onclose
	}: { days: number; gentle: boolean; friends: string[]; quiet?: boolean; ontell: () => void; onclose: () => void } = $props();

	const line = $derived(celebrationLine(days, gentle));
	const tellLabel = $derived(friends.length === 1 ? `Tell ${friends[0]}` : 'Tell the group');
	let told = $state(false);
	// The tile starts one short and flips over to the milestone.
	let shown = $state(untrack(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? days : days - 1)));
	let dialog = $state<HTMLDialogElement>();

	onMount(() => {
		dialog?.showModal();
		const t = setTimeout(() => (shown = days), 450);
		try {
			navigator.vibrate?.([60, 40, 90]);
		} catch {
			// Not every phone can buzz. Fine.
		}
		return () => clearTimeout(t);
	});

	function tell() {
		if (told) return;
		told = true;
		ontell();
	}
</script>

<dialog bind:this={dialog} onclose={onclose} aria-label={`${days} days straight`}>
	{#if !quiet}<Confetti big />{/if}
	<Stripes />
	<div class="inner">
		<p class="kicker">Milestone unlocked</p>
		<FlipNumber value={shown} digits={String(days).length} size={168} label="days straight" />
		<h1>Days straight</h1>

		<img class="chet" src={COACH_PHOTO} alt={COACH_NAME} width="132" height="132" />
		<p class="bubble"><EmojiText text={line} /></p>
		<p class="label who">{COACH_NAME}</p>

		<div class="buttons">
			{#if friends.length}
				<NeonButton type="button" disabled={told} onclick={tell}>{told ? 'Told. Stand by for applause' : tellLabel}</NeonButton>
			{/if}
			<button type="button" class="text-button" onclick={() => dialog?.close()}>Back to it</button>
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
		gap: 14px;
		padding: 32px 24px 28px;
		text-align: center;
	}
	.kicker {
		margin: 0;
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.9375rem;
		letter-spacing: 4px;
		text-transform: uppercase;
		color: var(--pink);
		text-shadow: var(--glow-pink);
	}
	h1 {
		margin: 0;
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 1.875rem;
		line-height: 1.1;
		color: var(--yellow);
		text-shadow: var(--glow-yellow);
		text-transform: uppercase;
	}
	.chet {
		margin-top: 10px;
		width: 132px;
		height: 132px;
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
	@media (prefers-reduced-motion: reduce) {
		.chet {
			animation: none;
		}
	}
</style>

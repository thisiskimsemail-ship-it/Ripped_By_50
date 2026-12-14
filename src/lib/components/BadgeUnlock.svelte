<!--
  The badge award show (Kim: "epic. Laser beam disco lights and unicorns").
  Act 1: the lights go down and laser beams sweep the screen.
  Act 2: a disco ball drops, light spots spin everywhere, neon unicorns
         gallop across.
  Act 3: a flash, and Kim's picture of Chet bursts out of the badge, with
         confetti and a line from Chet. Levels 2 and 3 reveal a bonus Chet.
  A tap skips straight to the reveal. About six seconds in all.
  With Reduce Motion on, or in a tough week (quiet), it goes straight to a
  calm reveal: no lasers, ball, unicorns or confetti.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import { revealPicture } from '#lib/badge-pictures.ts';
	import { BADGE_UNLOCK_GENTLE, BADGE_UNLOCK_LINES, badgeDef, countText, LEVEL_NAMES, type BadgeId } from '../../../supabase/functions/_shared/badges.ts';
	import BadgeArt from './BadgeArt.svelte';
	import Confetti from './Confetti.svelte';
	import NeonButton from './NeonButton.svelte';

	let { id, level, gentle, quiet = false, more = 0, onclose }: { id: BadgeId; level: number; gentle: boolean; quiet?: boolean; more?: number; onclose: () => void } = $props();

	const def = $derived(badgeDef(id)!);
	const count = $derived(countText(def, def.levels[level - 1]));
	const line = $derived(
		gentle ? BADGE_UNLOCK_GENTLE({ name: def.name, count }) : BADGE_UNLOCK_LINES[(def.name.length + level) % BADGE_UNLOCK_LINES.length]({ name: def.name, count, top: level === 3 })
	);
	const picture = $derived(revealPicture(id, level));

	let dialog = $state<HTMLDialogElement>();
	/** 0 lasers, 1 disco and unicorns, 2 the reveal. */
	let act = $state(0);
	let calm = $state(false);
	const timers: ReturnType<typeof setTimeout>[] = [];

	// Light spots thrown by the disco ball: fixed places, so every show looks the same.
	const SPOTS = Array.from({ length: 22 }, (_, i) => ({
		x: (i * 37) % 100,
		y: (i * 53 + 11) % 100,
		c: ['var(--pink)', 'var(--cyan)', 'var(--yellow)', '#ffffff'][i % 4],
		d: (i % 5) * 0.12
	}));
	const UNICORNS = [
		{ top: 64, delay: 0, size: 120, flip: false },
		{ top: 78, delay: 0.35, size: 90, flip: false },
		{ top: 48, delay: 0.2, size: 70, flip: true }
	];

	function reveal() {
		timers.forEach(clearTimeout);
		act = 2;
		buzz([60, 40, 60, 40, 140]);
	}
	function buzz(p: number[]) {
		try {
			navigator.vibrate?.(p);
		} catch {
			// Not every phone can buzz. Fine.
		}
	}

	onMount(() => {
		calm = quiet || matchMedia('(prefers-reduced-motion: reduce)').matches;
		dialog?.showModal();
		if (calm) {
			act = 2;
			return;
		}
		buzz([30]);
		timers.push(setTimeout(() => ((act = 1), buzz([30, 60, 30])), 1300));
		timers.push(setTimeout(reveal, 3600));
		return () => timers.forEach(clearTimeout);
	});
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} {onclose} class:calm aria-label={`Badge unlocked: ${def.name}, ${LEVEL_NAMES[level]}`} onclick={() => act < 2 && reveal()}>
	{#if !calm}
		<div class="stage" class:lit={act >= 1} class:done={act === 2} aria-hidden="true">
			<div class="lasers">
				{#each [0, 1, 2, 3, 4, 5] as n (n)}<span class="beam b{n}"></span>{/each}
			</div>
			{#if act >= 1}
				<div class="spots">
					{#each SPOTS as s, i (i)}<span style="left:{s.x}%;top:{s.y}%;background:{s.c};color:{s.c};animation-delay:{s.d}s"></span>{/each}
				</div>
				<div class="ball">
					<span class="string"></span>
					<span class="mirror"></span>
				</div>
				{#each UNICORNS as u, i (i)}
					<svg class="unicorn" class:flip={u.flip} style="top:{u.top}%;width:{u.size}px;animation-delay:{u.delay}s" viewBox="0 0 120 90">
						<g class="trot" style="animation-delay:{u.delay}s">
							<path class="rainbow" d="M6 44c10-6 18-4 26 0" />
							<path class="rainbow r2" d="M4 50c10-6 20-4 28 0" />
							<ellipse class="body" cx="52" cy="48" rx="26" ry="15" />
							<path class="body" d="M70 42l12-18 14 2 6 10-6 4-8-4-6 16z" />
							<path class="horn" d="M93 24l9-20-2 22z" />
							<path class="mane" d="M80 24c-6 2-10 8-12 16M85 26c-5 3-8 9-9 14" />
							<path class="leg l1" d="M36 58l-4 22M46 60l2 21" />
							<path class="leg l2" d="M62 60l-3 21M72 56l5 22" />
							<circle class="eye" cx="92" cy="31" r="1.6" />
						</g>
					</svg>
				{/each}
			{/if}
			<p class="incoming">{act === 0 ? 'Lights down' : 'Here it comes'}</p>
			<p class="skip label">Tap to skip</p>
		</div>
	{/if}

	{#if act === 2}
		{#if !calm}<div class="flash" aria-hidden="true"></div>{/if}
		{#if !calm}<Confetti big={level === 3} />{/if}
		<div class="inner">
			<p class="kicker">Badge unlocked</p>
			<div class="burst l{level}">
				{#if !calm}<span class="rays" aria-hidden="true"></span>{/if}
				<div class="reveal"><BadgeArt {id} {level} {picture} size={250} /></div>
			</div>
			<h1>{def.name}</h1>
			<p class="label level l{level}">{LEVEL_NAMES[level]} · {count}</p>

			<div class="chet-row">
				<img class="chet" src={COACH_PHOTO} alt={COACH_NAME} width="64" height="64" />
				<p class="bubble">{line}</p>
			</div>

			<div class="buttons">
				<NeonButton type="button" onclick={() => dialog?.close()}>{more ? 'Next one' : 'Back to it'}</NeonButton>
				{#if !more}<a class="text-button" href="/badges">See your badges</a>{/if}
			</div>
		</div>
	{/if}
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
		background: #05030c;
		color: var(--text);
		overflow-x: hidden;
		overflow-y: auto;
		outline: none;
	}
	dialog::backdrop {
		background: #05030c;
	}
	dialog.calm {
		background: var(--bg);
	}

	/* ---- Acts 1 and 2: the light show ---------------------------------------- */
	.stage {
		position: fixed;
		inset: 0;
		overflow: hidden;
		pointer-events: none;
		transition: opacity 400ms ease;
	}
	.stage.done {
		opacity: 0.35;
	}
	.lasers {
		position: absolute;
		inset: 0;
	}
	.beam {
		position: absolute;
		bottom: -10%;
		width: 4px;
		height: 140vh;
		transform-origin: 50% 100%;
		border-radius: 4px;
		opacity: 0.9;
		filter: blur(0.5px);
	}
	.b0,
	.b3 {
		left: 6%;
		background: linear-gradient(to top, var(--pink), transparent 85%);
		box-shadow: 0 0 14px 3px rgba(255, 46, 136, 0.7);
	}
	.b1,
	.b4 {
		right: 6%;
		background: linear-gradient(to top, var(--cyan), transparent 85%);
		box-shadow: 0 0 14px 3px rgba(34, 225, 255, 0.7);
	}
	.b2,
	.b5 {
		left: 50%;
		background: linear-gradient(to top, #6dff8a, transparent 85%);
		box-shadow: 0 0 14px 3px rgba(109, 255, 138, 0.6);
	}
	.b0 {
		animation: sweep-r 1.6s ease-in-out infinite alternate;
	}
	.b3 {
		animation: sweep-r 1.1s ease-in-out -0.5s infinite alternate;
	}
	.b1 {
		animation: sweep-l 1.4s ease-in-out infinite alternate;
	}
	.b4 {
		animation: sweep-l 1.2s ease-in-out -0.3s infinite alternate;
	}
	.b2 {
		animation: sweep-c 1.8s ease-in-out infinite alternate;
	}
	.b5 {
		animation: sweep-c 1.3s ease-in-out -0.8s infinite alternate;
		background: linear-gradient(to top, var(--yellow), transparent 85%);
		box-shadow: 0 0 14px 3px rgba(245, 255, 61, 0.6);
	}
	@keyframes sweep-r {
		from {
			transform: rotate(8deg);
		}
		to {
			transform: rotate(62deg);
		}
	}
	@keyframes sweep-l {
		from {
			transform: rotate(-8deg);
		}
		to {
			transform: rotate(-62deg);
		}
	}
	@keyframes sweep-c {
		from {
			transform: rotate(-40deg);
		}
		to {
			transform: rotate(40deg);
		}
	}

	.spots {
		position: absolute;
		inset: -20%;
		animation: spin 6s linear infinite;
	}
	.spots span {
		position: absolute;
		width: 14px;
		height: 14px;
		border-radius: 50%;
		filter: blur(1px);
		box-shadow: 0 0 12px 4px currentColor;
		animation: twinkle 0.6s ease-in-out infinite alternate;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	@keyframes twinkle {
		from {
			opacity: 0.25;
			transform: scale(0.7);
		}
		to {
			opacity: 1;
			transform: scale(1.2);
		}
	}

	.ball {
		position: absolute;
		left: 50%;
		top: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		transform: translateX(-50%);
		animation: drop 700ms cubic-bezier(0.3, 1.5, 0.5, 1) both;
	}
	.string {
		width: 2px;
		height: 70px;
		background: #8a80b8;
	}
	.mirror {
		width: 96px;
		height: 96px;
		border-radius: 50%;
		background:
			repeating-linear-gradient(0deg, transparent 0 9px, rgba(13, 11, 26, 0.65) 9px 11px),
			repeating-linear-gradient(90deg, transparent 0 9px, rgba(13, 11, 26, 0.65) 9px 11px),
			radial-gradient(circle at 35% 30%, #ffffff, #c9c2e8 30%, #6b5fa3 70%, #2a2350);
		box-shadow:
			0 0 30px rgba(255, 255, 255, 0.5),
			0 0 60px rgba(34, 225, 255, 0.35);
		animation: shimmer 0.5s steps(2) infinite;
	}
	@keyframes drop {
		from {
			transform: translate(-50%, -200px);
		}
	}
	@keyframes shimmer {
		50% {
			filter: hue-rotate(60deg) brightness(1.2);
		}
	}

	.unicorn {
		position: absolute;
		left: 0;
		height: auto;
		overflow: visible;
		animation: gallop 2.4s linear both;
	}
	.unicorn.flip {
		animation-name: gallop-back;
	}
	.trot {
		animation: hop 0.32s ease-in-out infinite alternate;
	}
	@keyframes gallop {
		from {
			transform: translateX(-160px);
		}
		to {
			transform: translateX(calc(100vw + 40px));
		}
	}
	@keyframes gallop-back {
		from {
			transform: translateX(calc(100vw + 40px)) scaleX(-1);
		}
		to {
			transform: translateX(-160px) scaleX(-1);
		}
	}
	@keyframes hop {
		from {
			transform: translateY(0);
		}
		to {
			transform: translateY(-7px);
		}
	}
	.body {
		fill: #f5f2ff;
		stroke: var(--pink);
		stroke-width: 2;
		stroke-linejoin: round;
		filter: drop-shadow(0 0 6px rgba(255, 46, 136, 0.8));
	}
	.horn {
		fill: var(--yellow);
		filter: drop-shadow(0 0 5px rgba(245, 255, 61, 0.9));
	}
	.mane {
		fill: none;
		stroke: var(--cyan);
		stroke-width: 4;
		stroke-linecap: round;
	}
	.leg {
		fill: none;
		stroke: #f5f2ff;
		stroke-width: 5;
		stroke-linecap: round;
	}
	.leg.l1 {
		animation: kick 0.32s ease-in-out infinite alternate;
		transform-origin: 40px 58px;
	}
	.leg.l2 {
		animation: kick 0.32s ease-in-out -0.16s infinite alternate;
		transform-origin: 66px 58px;
	}
	@keyframes kick {
		from {
			transform: rotate(-14deg);
		}
		to {
			transform: rotate(14deg);
		}
	}
	.eye {
		fill: var(--bg);
	}
	.rainbow {
		fill: none;
		stroke: var(--pink);
		stroke-width: 5;
		stroke-linecap: round;
	}
	.rainbow.r2 {
		stroke: var(--yellow);
	}

	.incoming {
		position: absolute;
		left: 0;
		right: 0;
		top: 42%;
		margin: 0;
		text-align: center;
		font-family: var(--font-head);
		font-size: 1.75rem;
		text-transform: uppercase;
		color: var(--text);
		text-shadow: var(--glow-pink), 0 0 24px rgba(255, 46, 136, 0.8);
		animation: pulse 0.5s ease-in-out infinite alternate;
	}
	.lit .incoming {
		top: 30%;
	}
	.done .incoming,
	.done .skip {
		display: none;
	}
	.skip {
		position: absolute;
		left: 0;
		right: 0;
		bottom: calc(24px + var(--safe-bottom));
		margin: 0;
		text-align: center;
		color: var(--muted);
	}
	@keyframes pulse {
		to {
			opacity: 0.55;
			transform: scale(1.04);
		}
	}

	/* ---- Act 3: the reveal ------------------------------------------------------ */
	.flash {
		position: fixed;
		inset: 0;
		background: #fff;
		pointer-events: none;
		animation: flash 500ms ease-out both;
	}
	@keyframes flash {
		from {
			opacity: 0.9;
		}
		to {
			opacity: 0;
		}
	}
	.inner {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		padding: calc(28px + var(--safe-top)) 24px calc(24px + var(--safe-bottom));
		text-align: center;
	}
	.kicker {
		margin: 0;
		font-family: var(--font-head);
		font-size: 1.375rem;
		text-transform: uppercase;
		color: var(--pink);
		text-shadow: var(--glow-pink), 0 0 20px rgba(255, 46, 136, 0.7);
		animation: slam 500ms cubic-bezier(0.2, 1.6, 0.4, 1) both;
	}
	@keyframes slam {
		from {
			transform: scale(2.4);
			opacity: 0;
		}
	}
	.burst {
		position: relative;
		display: grid;
		place-items: center;
		width: 290px;
		height: 310px;
	}
	.rays {
		position: absolute;
		inset: -30px;
		border-radius: 50%;
		background: repeating-conic-gradient(from 0deg, rgba(255, 46, 136, 0.35) 0 10deg, transparent 10deg 20deg, rgba(34, 225, 255, 0.3) 20deg 30deg, transparent 30deg 40deg);
		mask: radial-gradient(circle, #000 30%, transparent 70%);
		animation: spin 8s linear infinite;
	}
	.l3 .rays {
		background: repeating-conic-gradient(from 0deg, rgba(245, 255, 61, 0.4) 0 10deg, transparent 10deg 20deg, rgba(255, 46, 136, 0.3) 20deg 30deg, transparent 30deg 40deg);
	}
	.reveal {
		position: relative;
		animation: burst-in 900ms cubic-bezier(0.2, 1.5, 0.4, 1) 150ms both;
	}
	@keyframes burst-in {
		0% {
			transform: scale(0.1) rotate(-30deg);
			filter: brightness(4) blur(8px);
			opacity: 0;
		}
		60% {
			filter: brightness(1.6) blur(0);
			opacity: 1;
		}
		100% {
			transform: none;
			filter: none;
		}
	}
	h1 {
		margin: 0;
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 2rem;
		line-height: 1.1;
		text-transform: uppercase;
		text-shadow: var(--glow-cyan);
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
	.chet-row {
		display: flex;
		align-items: center;
		gap: 12px;
		max-width: 360px;
		margin-top: 6px;
		text-align: left;
	}
	.chet {
		flex: none;
		width: 64px;
		height: 64px;
		border-radius: 50%;
		object-fit: cover;
		box-shadow: 0 0 0 3px var(--pink), 0 0 20px rgba(255, 46, 136, 0.55);
	}
	.bubble {
		margin: 0;
		padding: 12px 14px;
		border: 1px solid var(--cyan);
		border-radius: 14px;
		background: var(--panel);
		font-size: 1rem;
		line-height: 1.35;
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
	.calm .kicker,
	.calm .reveal {
		animation: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.kicker,
		.reveal,
		.rays,
		.flash {
			animation: none;
		}
	}
</style>

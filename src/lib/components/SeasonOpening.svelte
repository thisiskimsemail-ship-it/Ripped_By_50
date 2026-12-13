<!--
  The season opens: three full-screen scenes from Coach Chet, shown once per
  person at the start of a season. Scene one is the title, scene two is the
  goal, scene three is the from-scratch send-off with one of Martha's own
  lines. Scenes move on by themselves; a tap skips ahead.
  With Reduce Motion on, nothing moves and scenes change only on a tap.
  In a tough week (quiet) there is no confetti and Chet's line is the calm one.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import { OPENING, OPENING_QUOTE } from '#lib/season-opening.ts';
	import Avatar from './Avatar.svelte';
	import Confetti from './Confetti.svelte';
	import FlipNumber from './FlipNumber.svelte';
	import NeonButton from './NeonButton.svelte';
	import Stripes from './Stripes.svelte';

	let {
		name,
		days,
		firstDay,
		people,
		quiet = false,
		onclose
	}: { name: string; days: number; firstDay: boolean; people: { name: string; photo: string | null }[]; quiet?: boolean; onclose: () => void } = $props();

	const SCENES = 3;
	const HOLD = [3600, 4200];
	let scene = $state(0);
	let count = $state(0);
	let dialog = $state<HTMLDialogElement>();
	let still = false;
	let timer: ReturnType<typeof setTimeout> | undefined;

	function next() {
		clearTimeout(timer);
		if (scene < SCENES - 1) show(scene + 1);
	}
	function show(n: number) {
		scene = n;
		if (n === 1) countUp();
		if (!still && n < SCENES - 1) timer = setTimeout(() => show(n + 1), HOLD[n]);
	}
	/** The goal flips up to its number. Straight there with Reduce Motion on. */
	function countUp() {
		if (still) {
			count = days;
			return;
		}
		count = 0;
		const steps = [0.2, 0.45, 0.7, 0.9, 1].map((f) => Math.round(days * f));
		steps.forEach((v, i) => setTimeout(() => (count = v), 350 + i * 260));
	}

	onMount(() => {
		still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		dialog?.showModal();
		show(0);
		try {
			navigator.vibrate?.([60, 40, 60, 40, 120]);
		} catch {
			// Not every phone can buzz. Fine.
		}
		return () => clearTimeout(timer);
	});
</script>

<dialog bind:this={dialog} {onclose} aria-label={`${name} ${firstDay ? 'starts today' : 'is on'}`}>
	{#if scene === 2 && !quiet}<Confetti big />{/if}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="stage" onclick={(e) => !(e.target as HTMLElement).closest('button, a') && next()}>
		<div class="beams" aria-hidden="true"><i></i><i></i><i></i></div>
		<Stripes />

		{#key scene}
			{#if scene === 0}
				<section class="scene s0">
					<p class="kicker">{OPENING.presents}</p>
					<h1 class="title">{name}</h1>
					<p class="sub">{firstDay ? OPENING.today : OPENING.on}</p>
					<img class="chet big" src={COACH_PHOTO} alt={COACH_NAME} width="168" height="168" />
					<p class="hype">{OPENING.hype}</p>
				</section>
			{:else if scene === 1}
				<section class="scene s1">
					<p class="kicker">The goal</p>
					<div class="number"><FlipNumber value={count} digits={String(days).length} size={96} label="days each" /></div>
					<h1 class="days">Days {people.length > 1 ? 'each' : ''}</h1>
					<ul class="team">
						{#each people as p (p.name)}
							<li><Avatar name={p.name} path={p.photo} size={64} /><span class="label">{p.name}</span></li>
						{/each}
					</ul>
					<p class="hype">{OPENING.eachLine}</p>
				</section>
			{:else}
				<section class="scene s2">
					<p class="kicker">How we do it</p>
					<ul class="scratch">
						{#each OPENING.scratch as line, i (line)}<li style="--i: {i}">{line}</li>{/each}
					</ul>
					<figure class="quote">
						<blockquote>“{OPENING_QUOTE}”</blockquote>
						<figcaption class="label">Martha</figcaption>
					</figure>
					<div class="says">
						<img class="chet" src={COACH_PHOTO} alt={COACH_NAME} width="72" height="72" />
						<p class="bubble">{quiet ? OPENING.chetGentle : OPENING.chet}</p>
					</div>
					<div class="go"><NeonButton type="button" onclick={() => dialog?.close()}>{OPENING.go}</NeonButton></div>
				</section>
			{/if}
		{/key}

		<div class="dots" aria-hidden="true">
			{#each [0, 1, 2] as n (n)}<i class:on={n === scene}></i>{/each}
		</div>
		{#if scene < SCENES - 1}<button type="button" class="text-button skip" onclick={() => dialog?.close()}>Skip</button>{/if}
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
		overflow: hidden;
	}
	dialog::backdrop {
		background: var(--bg);
	}
	.stage {
		position: relative;
		height: 100%;
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}
	/* Three slow sweeps of light behind everything. */
	.beams {
		position: absolute;
		inset: 0;
		pointer-events: none;
		overflow: hidden;
	}
	.beams i {
		position: absolute;
		bottom: -20%;
		left: 50%;
		width: 34%;
		height: 150%;
		transform-origin: 50% 100%;
		opacity: 0.16;
		background: linear-gradient(to top, var(--pink), transparent 75%);
		clip-path: polygon(42% 100%, 58% 100%, 100% 0, 0 0);
		animation: sweep 5s ease-in-out infinite alternate;
	}
	.beams i:nth-child(2) {
		background: linear-gradient(to top, var(--cyan), transparent 75%);
		animation-duration: 6.5s;
		animation-direction: alternate-reverse;
	}
	.beams i:nth-child(3) {
		background: linear-gradient(to top, var(--yellow), transparent 75%);
		opacity: 0.1;
		animation-duration: 8s;
	}
	@keyframes sweep {
		from {
			transform: translateX(-50%) rotate(-28deg);
		}
		to {
			transform: translateX(-50%) rotate(28deg);
		}
	}
	.scene {
		position: relative;
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 14px;
		padding: 24px 24px 72px;
		text-align: center;
	}
	.scene > * {
		animation: rise 0.55s cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
	}
	.scene > :nth-child(2) {
		animation-delay: 0.15s;
	}
	.scene > :nth-child(3) {
		animation-delay: 0.45s;
	}
	.scene > :nth-child(4) {
		animation-delay: 0.75s;
	}
	.scene > :nth-child(5) {
		animation-delay: 1.05s;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(26px) scale(0.94);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}
	p,
	h1,
	ul,
	figure,
	blockquote {
		margin: 0;
	}
	.kicker {
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.9375rem;
		letter-spacing: 4px;
		text-transform: uppercase;
		color: var(--cyan);
	}
	.title {
		font-family: var(--font-head);
		font-weight: 400;
		font-size: clamp(3rem, 17vw, 4.75rem);
		line-height: 0.95;
		text-transform: uppercase;
		color: var(--pink);
		text-shadow: var(--glow-pink);
		animation:
			rise 0.55s 0.15s cubic-bezier(0.2, 0.9, 0.3, 1.2) both,
			flicker 2.8s 0.9s linear infinite;
	}
	@keyframes flicker {
		0%,
		6%,
		9%,
		100% {
			opacity: 1;
		}
		7%,
		8% {
			opacity: 0.55;
		}
	}
	.sub {
		font-family: var(--font-head);
		font-size: 1.75rem;
		text-transform: uppercase;
		color: var(--yellow);
	}
	.hype {
		max-width: 300px;
		font-size: 1.125rem;
		line-height: 1.35;
	}
	.chet {
		border-radius: 50%;
		object-fit: cover;
		box-shadow:
			0 0 0 3px var(--pink),
			0 0 24px rgba(255, 46, 136, 0.55);
	}
	.chet.big {
		width: 168px;
		height: 168px;
		margin-top: 8px;
		animation:
			rise 0.55s 0.75s cubic-bezier(0.2, 0.9, 0.3, 1.2) both,
			bob 2.2s 1.3s ease-in-out infinite;
	}
	@keyframes bob {
		0%,
		100% {
			transform: translateY(0) rotate(-2deg);
		}
		50% {
			transform: translateY(-8px) rotate(2deg);
		}
	}
	.days {
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 2.25rem;
		text-transform: uppercase;
		color: var(--yellow);
	}
	.team {
		list-style: none;
		padding: 0;
		display: flex;
		justify-content: center;
		flex-wrap: wrap;
		gap: 20px;
	}
	.team li {
		display: grid;
		justify-items: center;
		gap: 6px;
	}
	.scratch {
		list-style: none;
		padding: 0;
		display: grid;
		gap: 6px;
		font-family: var(--font-head);
		font-size: clamp(1.5rem, 7.5vw, 2rem);
		line-height: 1.1;
		text-transform: uppercase;
	}
	.scratch li {
		animation: rise 0.5s calc(0.3s + var(--i) * 0.45s) cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
	}
	.scratch li:nth-child(1) {
		color: var(--cyan);
	}
	.scratch li:nth-child(2) {
		color: var(--pink);
		text-shadow: var(--glow-pink);
	}
	.scratch li:nth-child(3) {
		color: var(--yellow);
	}
	.quote {
		max-width: 320px;
		padding: 14px 16px;
		border-top: 1px solid var(--line);
		border-bottom: 1px solid var(--line);
		display: grid;
		gap: 6px;
		animation-delay: 1.7s !important;
	}
	blockquote {
		font-size: 1.125rem;
		line-height: 1.35;
		font-style: italic;
	}
	.quote figcaption {
		color: var(--cyan);
	}
	.says {
		display: flex;
		align-items: center;
		gap: 12px;
		max-width: 340px;
		text-align: left;
		animation-delay: 2.1s !important;
	}
	.says .chet {
		flex: none;
		width: 72px;
		height: 72px;
	}
	.bubble {
		padding: 10px 12px;
		border: 1px solid var(--cyan);
		border-radius: 14px;
		background: var(--panel);
		line-height: 1.35;
	}
	.go {
		width: 100%;
		animation-delay: 2.5s !important;
	}
	.dots {
		position: absolute;
		left: 0;
		right: 0;
		bottom: calc(22px + env(safe-area-inset-bottom));
		display: flex;
		justify-content: center;
		gap: 8px;
	}
	.dots i {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--line);
	}
	.dots i.on {
		background: var(--pink);
		box-shadow: var(--glow-pink);
	}
	.skip {
		position: absolute;
		right: 12px;
		bottom: calc(6px + env(safe-area-inset-bottom));
	}
	@media (prefers-reduced-motion: reduce) {
		.beams,
		.dots {
			display: none;
		}
		.scene > *,
		.scratch li,
		.title,
		.chet.big {
			animation: none !important;
		}
	}
</style>

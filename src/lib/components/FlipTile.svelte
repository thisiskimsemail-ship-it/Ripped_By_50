<!--
  One split-flap tile showing one character. When `value` changes, the top
  half folds down over the old value like a real flip-clock (DESIGN.md §5).
  With Reduce Motion on, the new value just appears.
-->
<script lang="ts">
	import { untrack } from 'svelte';

	let { value, size = 64 }: { value: string; size?: number } = $props();

	// What each half is currently showing. `prev` is the outgoing value.
	// They start at the first value, then the effect below moves them on.
	let current = $state(untrack(() => value));
	let prev = $state(untrack(() => value));
	let flipping = $state(false);
	let flipKey = $state(0);
	let timer: ReturnType<typeof setTimeout> | undefined;

	// Runs only when `value` changes. The rest is untracked so updating the
	// halves doesn't re-run this and cancel the timer that ends the flip.
	$effect(() => {
		const next = value;
		untrack(() => {
			if (next === current) return;
			prev = current;
			current = next;
			const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
			if (reduce) return;
			// A new key rebuilds the flaps, so quick changes still flip from the start.
			flipKey += 1;
			flipping = true;
			clearTimeout(timer);
			timer = setTimeout(() => (flipping = false), 700);
		});
	});

	$effect(() => () => clearTimeout(timer));

	const width = $derived(Math.round(size * 0.72));
</script>

<span
	class="tile"
	class:flipping
	style="--h: {size}px; --w: {width}px"
	aria-hidden="true"
>
	<!-- Static halves: new value on top, and on the bottom once the flap lands -->
	<span class="half top"><span class="glyph">{current}</span></span>
	<span class="half bottom"><span class="glyph">{flipping ? prev : current}</span></span>
	{#if flipping}
		{#key flipKey}
			<!-- Moving flaps: old top falls away, new bottom swings in -->
			<span class="half top flap-out"><span class="glyph">{prev}</span></span>
			<span class="half bottom flap-in"><span class="glyph">{current}</span></span>
		{/key}
	{/if}
	<span class="seam"></span>
</span>

<style>
	.tile {
		position: relative;
		display: inline-block;
		width: var(--w);
		height: var(--h);
		border-radius: 10px;
		box-shadow: var(--tile-edge);
		perspective: calc(var(--h) * 4);
		font-family: var(--font-digits);
		font-weight: 800;
		font-size: calc(var(--h) * 0.92);
		line-height: 1;
		color: var(--text);
	}

	.half {
		position: absolute;
		left: 0;
		right: 0;
		height: 50%;
		overflow: hidden;
		backface-visibility: hidden;
	}
	.top {
		top: 0;
		background: var(--tile-top);
		border-radius: 10px 10px 0 0;
		transform-origin: bottom;
	}
	.bottom {
		bottom: 0;
		background: var(--tile-bottom);
		border-radius: 0 0 10px 10px;
		transform-origin: top;
	}

	/* The glyph is full tile height; each half shows its own slice. */
	.glyph {
		position: absolute;
		left: 0;
		right: 0;
		height: var(--h);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.top .glyph {
		top: 0;
	}
	.bottom .glyph {
		bottom: 0;
	}

	.seam {
		position: absolute;
		left: 0;
		right: 0;
		top: calc(50% - 1.5px);
		height: 3px;
		background: var(--bg);
		z-index: 3;
	}

	.flap-out {
		z-index: 2;
		animation: fold-down 0.32s ease-in forwards;
	}
	.flap-in {
		z-index: 2;
		transform: rotateX(90deg);
		animation: swing-in 0.32s ease-out 0.3s forwards;
	}

	@keyframes fold-down {
		to {
			transform: rotateX(-90deg);
		}
	}
	@keyframes swing-in {
		to {
			transform: rotateX(0deg);
		}
	}
</style>

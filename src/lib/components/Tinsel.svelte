<!--
  Christmas Day tinsel: a neon garland strung across Home, with a slow
  shimmer. One of the app's hidden extras. Still with Reduce Motion on.
-->
<script lang="ts">
	const COLOURS = ['var(--pink)', 'var(--cyan)', 'var(--yellow)'];
	// 24 strands hanging off a sagging string.
	const strands = Array.from({ length: 24 }, (_, i) => {
		const x = 6 + i * 12.5;
		const sag = 10 * Math.sin((Math.PI * (x % 100)) / 100);
		return { x, y: 6 + sag, len: 9 + ((i * 7) % 5), colour: COLOURS[i % COLOURS.length], delay: (i % 6) * 0.25 };
	});
	const string = 'M0 6 Q50 26 100 6 T200 6 T300 6';
</script>

<svg class="tinsel" viewBox="0 0 300 34" preserveAspectRatio="none" role="img" aria-label="Christmas tinsel">
	<path d={string} fill="none" stroke="var(--line)" stroke-width="1.5" />
	{#each strands as s (s.x)}
		<g style="color: {s.colour}; animation-delay: {s.delay}s">
			<line x1={s.x - 3} y1={s.y} x2={s.x - 5} y2={s.y + s.len} />
			<line x1={s.x} y1={s.y} x2={s.x} y2={s.y + s.len + 3} />
			<line x1={s.x + 3} y1={s.y} x2={s.x + 5} y2={s.y + s.len} />
		</g>
	{/each}
</svg>

<style>
	.tinsel {
		display: block;
		width: 100%;
		height: 38px;
		overflow: visible;
	}
	line {
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
		filter: drop-shadow(0 0 3px currentColor);
	}
	g {
		animation: shimmer 2.4s ease-in-out infinite;
	}
	@keyframes shimmer {
		50% {
			opacity: 0.45;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		g {
			animation: none;
		}
	}
</style>

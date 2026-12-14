<!--
  One badge, drawn in code. Levelled badges are hexagons: an outline until
  earned, then cyan, pink and yellow for levels 1 to 3, with a pip for each
  level. Side quest badges are round and yellow once won.
-->
<script lang="ts">
	import { BADGE_GLYPHS, questGlyph } from '#lib/badge-art.ts';
	import { badgePicture } from '#lib/badge-pictures.ts';

	let {
		id,
		level = 0,
		quest = false,
		size = 96,
		pop = false,
		picture = null
	}: { id: string; level?: number; quest?: boolean; size?: number; pop?: boolean; picture?: string | null } = $props();
	// Kim's picture of Chet, only once earned. Until then a "?" keeps the surprise.
	const own = $derived(badgePicture(id, quest));
	const shown = $derived(level > 0 ? (picture ?? own) : null);
	const mystery = $derived(level === 0 && !!own);
	const uid = $props.id();
	const clip = `badge-clip-${uid}`;
	// Fixed drawings from badge-art.ts, never anything a person typed.
	const glyph = $derived(quest ? questGlyph(id) : (BADGE_GLYPHS[id] ?? ''));
	const HEX = 'M48 5 88 28v46L48 97 8 74V28z';
	const HEX_INNER = 'M48 14 80 32.5v37L48 88 16 69.5v-37z';
</script>

<svg class="badge l{quest ? (level ? 3 : 0) : level}" class:pop viewBox="0 0 96 {quest ? 102 : 112}" width={size} height={size * ((quest ? 102 : 112) / 96)} aria-hidden="true">
	<defs>
		<clipPath id={clip}>
			{#if quest}<circle cx="48" cy="51" r="41" />{:else}<path d="M48 7 86 29v44L48 95 10 73V29z" />{/if}
		</clipPath>
	</defs>
	{#if quest}
		<circle class="plate" cx="48" cy="51" r="43" />
		<circle class="ring" cx="48" cy="51" r="43" />
		<circle class="inner dashed" cx="48" cy="51" r="35.5" />
	{:else}
		<path class="plate" d={HEX} />
		<path class="ring" d={HEX} />
		{#if level >= 2}<path class="inner" d={HEX_INNER} />{/if}
		{#each [1, 2, 3] as n (n)}
			<path class="pip" class:on={level >= n} d="M{36 + (n - 1) * 12} 102.5l4-4 4 4-4 4z" />
		{/each}
	{/if}
	{#if shown}
		<image href={shown} x="4" y={quest ? 4 : 3} width="88" height="96" preserveAspectRatio="xMidYMid slice" clip-path="url(#{clip})" />
		{#if quest}<circle class="ring over" cx="48" cy="51" r="43" />{:else}<path class="ring over" d={HEX} />{/if}
	{:else if mystery}
		<text class="mystery" x="48" y={quest ? 64 : 64} text-anchor="middle">?</text>
	{:else}
		<g class="glyph" transform="translate(24 27) scale(2)">{@html glyph}</g>
	{/if}
</svg>

<style>
	.badge {
		--c: var(--line);
		--g: var(--muted);
		--tint: transparent;
		display: block;
		flex: none;
		overflow: visible;
	}
	.l1 {
		--c: var(--cyan);
		--g: var(--cyan);
		--tint: rgba(34, 225, 255, 0.1);
		filter: drop-shadow(0 0 6px rgba(34, 225, 255, 0.55));
	}
	.l2 {
		--c: var(--pink);
		--g: var(--pink);
		--tint: rgba(255, 46, 136, 0.14);
		filter: drop-shadow(0 0 7px rgba(255, 46, 136, 0.6));
	}
	.l3 {
		--c: var(--yellow);
		--g: var(--yellow);
		--tint: rgba(245, 255, 61, 0.14);
		filter: drop-shadow(0 0 8px rgba(245, 255, 61, 0.55));
	}
	.plate {
		fill: var(--tile-bottom);
	}
	.ring {
		fill: var(--tint);
		stroke: var(--c);
		stroke-width: 3.5;
		stroke-linejoin: round;
	}
	.l0 .ring {
		stroke-width: 2;
		stroke-dasharray: 5 5;
	}
	.inner {
		fill: none;
		stroke: var(--c);
		stroke-width: 1.2;
		stroke-linejoin: round;
		opacity: 0.7;
	}
	.dashed {
		stroke-dasharray: 2 5;
		stroke-linecap: round;
	}
	.l0 .dashed {
		display: none;
	}
	.pip {
		fill: none;
		stroke: var(--line);
		stroke-width: 1.5;
	}
	.pip.on {
		fill: var(--c);
		stroke: var(--c);
	}
	.ring.over {
		fill: none;
	}
	.mystery {
		font-family: var(--font-head);
		font-size: 38px;
		fill: var(--muted);
		opacity: 0.7;
	}
	.glyph {
		color: var(--g);
		fill: none;
		stroke: currentColor;
		stroke-width: 1.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.l0 .glyph {
		opacity: 0.55;
	}
	.pop {
		animation: pop 0.6s cubic-bezier(0.2, 1.4, 0.4, 1) both;
	}
	@keyframes pop {
		from {
			transform: scale(0.4) rotate(-14deg);
			opacity: 0;
		}
		to {
			transform: none;
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pop {
			animation: none;
		}
	}
</style>

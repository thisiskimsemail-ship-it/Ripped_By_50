<!-- The main glowing pill button. Text on pink is dark, never white (DESIGN.md §3). -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	let { children, ...rest }: HTMLButtonAttributes & { children: Snippet } = $props();
</script>

<button class="neon" {...rest}>{@render children()}</button>

<style>
	.neon {
		width: 100%;
		min-height: 56px;
		border: 0;
		border-radius: 999px;
		background: var(--pink);
		color: var(--bg);
		box-shadow: var(--button-glow);
		font-family: var(--font-head);
		font-size: 1.125rem;
		text-transform: uppercase;
		cursor: pointer;
	}
	.neon:active {
		transform: translateY(1px);
	}
	.neon:disabled {
		opacity: 0.5;
		box-shadow: none;
		cursor: default;
	}
</style>

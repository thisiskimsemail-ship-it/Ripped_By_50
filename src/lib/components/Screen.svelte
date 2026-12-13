<!-- Standard screen frame: title bar, stripes, scrollable body. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Stripes from './Stripes.svelte';

	let {
		title,
		back,
		children
	}: { title: string; back?: string; children: Snippet } = $props();
</script>

<header class="bar">
	{#if back}
		<a class="back" href={back} aria-label="Back">
			<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
				<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
			</svg>
		</a>
	{/if}
	<h1>{title}</h1>
</header>
<Stripes />
<main>
	{@render children()}
</main>

<style>
	.bar {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 16px 20px 12px;
		min-height: 60px;
	}
	.back {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--tap);
		height: var(--tap);
		margin-left: -12px;
		color: var(--cyan);
	}
	h1 {
		margin: 0;
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 1.25rem;
		text-transform: uppercase;
		color: var(--pink);
		text-shadow: var(--glow-pink);
	}
	main {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 20px;
		padding: 24px 20px 32px;
	}
</style>

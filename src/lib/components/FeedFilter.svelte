<!-- The three views of the Feed: everything, Sweaty (session photos), Fit (fit checks). -->
<script lang="ts">
	let { current }: { current: 'all' | 'photos' | 'fit' } = $props();

	const views = [
		{ id: 'all', label: 'All', href: '/feed' },
		{ id: 'photos', label: 'Sweaty', href: '/wall' },
		{ id: 'fit', label: 'Fit', href: '/wall?tab=fit' }
	] as const;
</script>

<nav class="views" aria-label="Feed views">
	{#each views as v (v.id)}
		<a href={v.href} data-sveltekit-replacestate class:on={current === v.id} aria-current={current === v.id ? 'page' : undefined}>{v.label}</a>
	{/each}
</nav>

<style>
	.views {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
		padding: 14px 20px 0;
	}
	a {
		height: 44px;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--line);
		border-radius: var(--radius-panel);
		background: var(--panel);
		color: var(--text);
		font-family: var(--font-head);
		font-size: 0.8125rem;
		text-transform: uppercase;
		text-decoration: none;
	}
	a.on {
		background: var(--cyan);
		border-color: var(--cyan);
		color: var(--bg);
		box-shadow: var(--glow-cyan);
	}
</style>

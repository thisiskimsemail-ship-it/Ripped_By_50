<!-- Bottom tabs: Home, Feed, Walls, Me. -->
<script lang="ts">
	import { page } from '$app/state';

	const tabs = [
		{ href: '/', label: 'Home', icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
		{ href: '/feed', label: 'Feed', icon: 'M3 4h18v16H3zM7 9h10M7 13h10M7 17h6' },
		{ href: '/wall', label: 'Walls', icon: 'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z' },
		{ href: '/welcome', label: 'Me', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4.5-6 8-6s7 2 8 6' }
	];
</script>

<nav aria-label="Main">
	{#each tabs as t (t.href)}
		{@const here = page.url.pathname === t.href}
		<a href={t.href} class:here aria-current={here ? 'page' : undefined}>
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d={t.icon} /></svg>
			{t.label}
		</a>
	{/each}
</nav>

<style>
	nav {
		position: sticky;
		bottom: 0;
		z-index: 5;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		border-top: 1px solid var(--line);
		background: var(--panel);
		padding: 8px 0 calc(8px + var(--safe-bottom));
		margin-bottom: calc(-1 * var(--safe-bottom));
	}
	a {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		min-height: var(--tap);
		text-decoration: none;
		color: var(--muted);
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.75rem;
		letter-spacing: 1px;
		text-transform: uppercase;
	}
	a.here {
		color: var(--pink);
	}
</style>

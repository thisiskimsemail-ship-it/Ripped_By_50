<!-- Bottom tabs: Home, Feed, Scores, Chat, Me. The photo walls are views of the Feed. Chat shows a dot when there's something new. -->
<script lang="ts">
	import { page } from '$app/state';
	import { chat } from '#lib/chat.svelte.ts';

	const tabs = [
		{ href: '/', label: 'Home', icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
		{ href: '/feed', label: 'Feed', icon: 'M3 4h18v16H3zM7 9h10M7 13h10M7 17h6' },
		{ href: '/scores', label: 'Scores', icon: 'M5 20v-8M12 20V5M19 20v-11M3 20h18' },
		{ href: '/chat', label: 'Chat', icon: 'M4 5h16v11H9l-5 4z' },
		{ href: '/welcome', label: 'Me', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4.5-6 8-6s7 2 8 6' }
	];
</script>

<nav aria-label="Main">
	{#each tabs as t (t.href)}
		{@const here = page.url.pathname === t.href || (t.href === '/feed' && page.url.pathname === '/wall')}
		<a href={t.href} class:here aria-current={here ? 'page' : undefined}>
			<span class="icon">
				<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d={t.icon} /></svg>
				{#if t.href === '/chat' && chat.unread > 0 && !here}<span class="dot"></span>{/if}
			</span>
			{t.label}{#if t.href === '/chat' && chat.unread > 0 && !here}<span class="visually-hidden">, {chat.unread} new</span>{/if}
		</a>
	{/each}
</nav>

<style>
	/* Fixed to the screen, not the page, so it can't float up on a short page
	   or get left mid-screen after the keyboard closes (Kim, 19 Dec 2026). */
	nav {
		position: fixed;
		left: 50%;
		bottom: 0;
		transform: translateX(-50%);
		width: 100%;
		max-width: 480px;
		z-index: 5;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		border-top: 1px solid var(--line);
		background: var(--panel);
		padding: 8px 0 calc(8px + var(--safe-bottom));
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
	.icon {
		position: relative;
		display: inline-flex;
	}
	.dot {
		position: absolute;
		top: -3px;
		right: -6px;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--yellow);
		box-shadow: 0 0 8px var(--yellow);
	}
	a.here {
		color: var(--pink);
	}
</style>

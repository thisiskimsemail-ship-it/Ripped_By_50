<script lang="ts">
	import '#lib/styles/global.css';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { app } from '#lib/app-state.svelte.ts';
	import { chat } from '#lib/chat.svelte.ts';
	import { logs } from '#lib/logs.svelte.ts';
	import { social } from '#lib/social.svelte.ts';
	import { keepUpToDate } from '#lib/updates.ts';
	import TabBar from '#lib/components/TabBar.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => {
		void app.start();
		keepUpToDate();
	});

	// Where each kind of person is allowed to be. Anyone signed out goes to
	// sign-in; anyone without a name goes to the welcome screen; anyone without
	// a group goes to start or join one. The page they asked for is kept in
	// `next`, so an invite link still works after signing in.
	function routeFor(path: string, search: string): string | null {
		const here = path + search;
		const next = page.url.searchParams.get('next');
		if (!app.session) {
			return path === '/signin' ? null : `/signin?next=${encodeURIComponent(here)}`;
		}
		if (!app.profile?.display_name) {
			if (path === '/welcome') return null;
			const keep = path === '/signin' ? (next ?? '/') : here;
			return `/welcome?next=${encodeURIComponent(keep)}`;
		}
		if (path === '/signin') return next ?? '/';
		if (!app.group && path !== '/group/new' && path !== '/join') return '/group/new';
		return null;
	}

	let allowed = $state(false);

	// Once we know the group, load everyone's logs and start sending any
	// saved on the phone while offline.
	$effect(() => {
		if (app.ready && app.members.length) {
			void logs.start();
			void social.start();
			void chat.start();
		}
	});

	$effect(() => {
		if (!app.ready) return;
		const target = routeFor(page.url.pathname, page.url.search);
		allowed = target === null;
		if (target) void goto(target, { replace: true });
	});
</script>

<svelte:head>
	<title>Ripped by 50</title>
</svelte:head>

<div class="app">
	{#if app.ready && allowed}
		{@render children()}
		{#if ['/', '/feed', '/scores', '/chat', '/wall'].includes(page.url.pathname)}<TabBar />{/if}
	{:else}
		<div class="splash" aria-label="Loading">
			<Wordmark />
		</div>
	{/if}
</div>

<style>
	.app {
		min-height: 100dvh;
		max-width: 480px;
		margin: 0 auto;
		padding-top: var(--safe-top);
		padding-bottom: var(--safe-bottom);
		display: flex;
		flex-direction: column;
	}
	.splash {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
	}
</style>

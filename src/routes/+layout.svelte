<script lang="ts">
	import '#lib/styles/global.css';
	import { afterNavigate, goto } from '$app/navigation';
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
	const showTabs = $derived(app.ready && allowed && ['/', '/feed', '/scores', '/chat', '/wall'].includes(page.url.pathname));
	// The page itself never scrolls; each screen scrolls inside #scroller and
	// the tab bar sits underneath it (Kim, 19 Dec 2026: the bar kept drifting
	// up on her iPhone). iPhone can still shift the whole page when the
	// keyboard opens, so once no field is in use it is put back.
	let scrollEl = $state<HTMLElement>();
	function settle() {
		setTimeout(() => {
			const el = document.activeElement;
			if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
			if (window.scrollY || window.scrollX) window.scrollTo(0, 0);
		}, 150);
	}
	onMount(() => {
		const vv = window.visualViewport;
		vv?.addEventListener('resize', settle);
		window.addEventListener('scroll', settle, { passive: true });
		return () => {
			vv?.removeEventListener('resize', settle);
			window.removeEventListener('scroll', settle);
		};
	});
	// A new screen starts at the top (the browser used to do this for us).
	afterNavigate(({ type, to }) => {
		if (type === 'popstate' || to?.url.hash) return;
		scrollEl?.scrollTo(0, 0);
	});
</script>

<svelte:head>
	<title>Ripped by 50</title>
</svelte:head>

<div class="app" class:tabs={showTabs} onfocusout={settle}>
	<div class="scroller" id="scroller" bind:this={scrollEl}>
		{#if app.ready && allowed}
			{@render children()}
		{:else}
			<div class="splash" aria-label="Loading">
				<Wordmark />
			</div>
		{/if}
	</div>
	{#if app.ready && allowed && showTabs}<TabBar />{/if}
</div>

<style>
	.app {
		height: 100%;
		height: 100dvh;
		max-width: 480px;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
	}
	.scroller {
		flex: 1;
		min-height: 0;
		overflow-x: clip;
		overflow-y: auto;
		overscroll-behavior: contain;
		-webkit-overflow-scrolling: touch;
		padding-top: var(--safe-top);
		padding-bottom: var(--safe-bottom);
		display: flex;
		flex-direction: column;
	}
	/* The tab bar has the safe area at the bottom. */
	.app.tabs .scroller {
		padding-bottom: 0;
	}
	.splash {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
	}
</style>

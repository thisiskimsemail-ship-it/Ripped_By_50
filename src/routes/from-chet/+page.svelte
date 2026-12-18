<!--
  From Chet: the last few weeks of what Coach Chet has told you, newest
  first. Tapping one opens the thing it is about. Private to you.
-->
<script lang="ts">
	import EmojiText from '#lib/components/EmojiText.svelte';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { app } from '#lib/app-state.svelte.ts';
	import { chetNotes } from '#lib/chet-notes.svelte.ts';
	import { COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import Screen from '#lib/components/Screen.svelte';
	import { addDays, localDateOf } from '#lib/core/dates.ts';

	// The ones that were new when this screen opened keep their mark while you read.
	let fresh = $state<string[]>([]);
	onMount(async () => {
		// Dev preview: /from-chet?sample shows a few made-up rows (nothing is saved).
		if (import.meta.env.DEV && page.url.searchParams.has('sample')) {
			const ago = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
			chetNotes.notes = [
				{ id: 's1', title: COACH_NAME, body: 'Kate just logged 30 minutes of walking. Go and give her some noise.', url: '/feed', created_at: ago(1), read_at: null },
				{ id: 's2', title: 'Side quest', body: 'This week: three different kinds of session between you. I am already clapping.', url: '/quests', created_at: ago(9), read_at: null },
				{ id: 's3', title: COACH_NAME, body: 'The week is in the books. Your recap is ready.', url: '/recap', created_at: ago(30), read_at: ago(29) }
			];
			chetNotes.loaded = true;
			fresh = ['s1', 's2'];
			return;
		}
		await chetNotes.load();
		fresh = chetNotes.notes.filter((n) => !n.read_at).map((n) => n.id);
		void chetNotes.markAllRead();
	});

	const zone = $derived(app.profile?.time_zone);
	function when(iso: string) {
		const at = new Date(iso);
		const day = localDateOf(at, zone);
		const today = localDateOf(new Date(), zone);
		const time = at.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: zone });
		if (day === today) return `Today, ${time}`;
		if (day === addDays(today, -1)) return `Yesterday, ${time}`;
		return `${at.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: zone })}, ${time}`;
	}
</script>

<Screen title="From Chet" back="/">
	<div class="intro">
		<a class="chet-link" href="/chet" aria-label="Meet Chet"><img src={COACH_PHOTO} alt="" width="48" height="48" /></a>
		<p class="muted">Everything {COACH_NAME} has told you lately, in case a notification got away. Only you can see this.</p>
	</div>

	{#if !chetNotes.loaded}
		<div class="panel"><p class="muted">Fetching them…</p></div>
	{:else if !chetNotes.notes.length}
		<div class="panel">
			<p>Nothing yet. When a friend logs, the quest starts or the recap is ready, it lands here.</p>
		</div>
	{:else}
		<ul>
			{#each chetNotes.notes as n (n.id)}
				<li class:fresh={fresh.includes(n.id)}>
					<a href={n.url.startsWith('/') ? n.url : '/'}>
						<span class="label when">{when(n.created_at)}{#if fresh.includes(n.id)}<span class="new"> · New</span>{/if}</span>
						{#if n.title && n.title !== COACH_NAME}<strong>{n.title}</strong>{/if}
						<span class="body"><EmojiText text={n.body} /></span>
					</a>
				</li>
			{/each}
		</ul>
		<p class="muted small">Kept for 30 days. Chat messages and evening reminders aren't listed.</p>
	{/if}
</Screen>

<style>
	.intro {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.intro img {
		flex: none;
		width: 48px;
		height: 48px;
		border-radius: 50%;
		object-fit: cover;
		border: 1px solid var(--cyan);
	}
	.muted {
		margin: 0;
		color: var(--muted);
	}
	.small {
		font-size: 0.8125rem;
		text-align: center;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
	}
	li a {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 12px 14px;
		border: 1px solid var(--line);
		border-left: 3px solid var(--line);
		border-radius: var(--radius-panel);
		background: var(--panel);
		color: inherit;
		text-decoration: none;
	}
	li.fresh a {
		border-left-color: var(--yellow);
	}
	.when {
		font-size: 0.75rem;
	}
	.new {
		color: var(--yellow);
	}
	strong {
		font-family: var(--font-label);
		font-weight: 700;
		letter-spacing: 0.5px;
		text-transform: uppercase;
		color: var(--cyan);
	}
	.body {
		line-height: 1.35;
		overflow-wrap: anywhere;
	}
</style>

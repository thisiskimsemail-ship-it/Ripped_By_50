<!-- The group's banner photo, shown large (DESIGN.md §9: real photos, never stock). -->
<script lang="ts">
	import { app, photoUrl } from '#lib/app-state.svelte.ts';
	import { bannerForWeek, WEEKLY_PREFIX } from '#lib/core/banners.ts';
	import { localDateOf } from '#lib/core/dates.ts';
	import { supabase } from '#lib/supabase.ts';

	/** The group's single banner, used when it has no weekly set. */
	let { path }: { path: string | null } = $props();

	// A group can have a set of weekly banners in its folder. If it does,
	// a new one comes up each Monday (on this person's own clock).
	let weekly = $state<string[] | null>(null);
	$effect(() => {
		const group = app.group?.id;
		weekly = null;
		if (!group) return;
		void supabase.storage
			.from('group-media')
			.list(group, { search: WEEKLY_PREFIX })
			.then(({ data }) => (weekly = (data ?? []).map((f) => f.name)));
	});
	const shown = $derived.by(() => {
		if (weekly === null) return null; // still looking
		const name = bannerForWeek(weekly, localDateOf(new Date(), app.profile?.time_zone ?? undefined));
		return name && app.group ? `${app.group.id}/${name}` : path;
	});

	let src = $state<string | null>(null);
	$effect(() => {
		const p = shown;
		src = null;
		if (p) void photoUrl('group-media', p).then((u) => (src = u));
	});
</script>

{#if shown}
	<div class="banner">
		{#if src}<img {src} alt="Group banner" />{/if}
	</div>
{/if}

<style>
	.banner {
		aspect-ratio: 3 / 1;
		border-radius: var(--radius-panel);
		overflow: hidden;
		background: var(--board);
		box-shadow: 0 0 0 1px var(--pink), 0 0 14px rgba(255, 46, 136, 0.35);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		/* The people are in the top left of the weekly banners. */
		object-position: 25% 30%;
		display: block;
	}
</style>

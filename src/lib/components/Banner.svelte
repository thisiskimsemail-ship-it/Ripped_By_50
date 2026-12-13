<!-- The group's banner photo, shown large (DESIGN.md §9: real photos, never stock). -->
<script lang="ts">
	import { photoUrl } from '#lib/app-state.svelte.ts';

	let { path }: { path: string | null } = $props();

	let src = $state<string | null>(null);
	$effect(() => {
		const p = path;
		src = null;
		if (p) void photoUrl('group-media', p).then((u) => (src = u));
	});
</script>

{#if path}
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
		display: block;
	}
</style>

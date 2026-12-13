<!-- A person's photo, or their initial on a neon ring if there's no photo. -->
<script lang="ts">
	import { photoUrl } from '#lib/app-state.svelte.ts';

	let {
		name,
		path,
		size = 44
	}: { name: string; path: string | null; size?: number } = $props();

	let src = $state<string | null>(null);
	$effect(() => {
		const p = path;
		src = null;
		if (p) void photoUrl('avatars', p).then((u) => (src = u));
	});

	const initial = $derived((name.trim()[0] ?? '?').toUpperCase());
</script>

<span class="avatar" style="--s: {size}px">
	{#if src}
		<img {src} alt="" />
	{:else}
		<span aria-hidden="true">{initial}</span>
	{/if}
</span>

<style>
	.avatar {
		flex: none;
		width: var(--s);
		height: var(--s);
		border-radius: 50%;
		overflow: hidden;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--board);
		box-shadow: 0 0 0 2px var(--cyan), 0 0 10px rgba(34, 225, 255, 0.4);
		font-family: var(--font-head);
		font-size: calc(var(--s) * 0.42);
		color: var(--cyan);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>

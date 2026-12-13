<!-- A private photo from the group's storage, loaded through a short-lived link. -->
<script lang="ts">
	import { photoUrl } from '#lib/app-state.svelte.ts';

	let { path, alt = '', square = false }: { path: string; alt?: string; square?: boolean } = $props();

	let src = $state<string | null>(null);
	$effect(() => {
		const p = path;
		src = null;
		void photoUrl('log-photos', p).then((u) => {
			if (p === path) src = u;
		});
	});
</script>

<div class="photo" class:square>
	{#if src}<img {src} {alt} loading="lazy" />{/if}
</div>

<style>
	.photo {
		width: 100%;
		min-height: 120px;
		background: #241d44;
	}
	.photo.square {
		aspect-ratio: 1;
		min-height: 0;
	}
	img {
		display: block;
		width: 100%;
		height: auto;
		max-height: 520px;
		object-fit: cover;
	}
	.square img {
		height: 100%;
	}
</style>

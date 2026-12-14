<!--
  A private photo from the group's storage, loaded through a short-lived link.
  With `video`, the photo is the clip's still frame: a play button on top,
  and the clip only downloads when someone taps it (saves the free allowance).
  In a square grid tile it just wears a small play mark.
-->
<script lang="ts">
	import { photoUrl } from '#lib/app-state.svelte.ts';
	import { VIDEO_LINES } from '#lib/video.ts';

	let { path, alt = '', square = false, video = null }: { path: string; alt?: string; square?: boolean; video?: string | null } = $props();

	let src = $state<string | null>(null);
	$effect(() => {
		const p = path;
		src = null;
		void photoUrl('log-photos', p).then((u) => {
			if (p === path) src = u;
		});
	});

	let clip = $state<string | null>(null);
	let loading = $state(false);
	let gone = $state(false);
	$effect(() => {
		void video;
		clip = null;
		gone = false;
	});

	async function play() {
		if (!video || loading) return;
		loading = true;
		const url = await photoUrl('videos', video);
		loading = false;
		if (url) clip = url;
		else gone = true;
	}
</script>

<div class="photo" class:square>
	{#if clip}
		<!-- svelte-ignore a11y_media_has_caption -->
		<video src={clip} poster={src ?? undefined} controls autoplay playsinline onerror={() => ((clip = null), (gone = true))}></video>
	{:else}
		{#if src}<img {src} {alt} loading="lazy" />{/if}
		{#if video && square}
			<span class="mark" aria-label="Video"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor" /></svg></span>
		{:else if video && !gone}
			<button type="button" class="play" onclick={play} aria-label={loading ? 'Loading video' : `Play video${alt ? `: ${alt}` : ''}`}>
				<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor" /></svg>
			</button>
		{/if}
		{#if gone}<p class="gone">{VIDEO_LINES.gone}</p>{/if}
	{/if}
</div>

<style>
	.photo {
		position: relative;
		width: 100%;
		min-height: 120px;
		background: #241d44;
	}
	.photo.square {
		aspect-ratio: 1;
		min-height: 0;
	}
	img,
	video {
		display: block;
		width: 100%;
		height: auto;
		max-height: 520px;
		object-fit: cover;
	}
	video {
		object-fit: contain;
		background: #000;
	}
	.square img {
		height: 100%;
	}
	.play {
		position: absolute;
		inset: 0;
		margin: auto;
		width: 68px;
		height: 68px;
		display: flex;
		align-items: center;
		justify-content: center;
		padding-left: 4px;
		border: 2px solid var(--cyan);
		border-radius: 50%;
		background: rgba(14, 10, 31, 0.72);
		color: var(--text);
		box-shadow: var(--glow-cyan);
		cursor: pointer;
	}
	.mark {
		position: absolute;
		right: 6px;
		top: 6px;
		width: 24px;
		height: 24px;
		display: flex;
		align-items: center;
		justify-content: center;
		padding-left: 2px;
		border-radius: 50%;
		background: rgba(14, 10, 31, 0.72);
		color: var(--text);
	}
	.gone {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		margin: 0;
		padding: 8px 12px;
		background: rgba(14, 10, 31, 0.8);
		font-size: 0.8125rem;
		color: var(--muted);
	}
</style>

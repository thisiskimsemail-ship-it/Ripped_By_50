<!--
  The walls: two photo grids, private to the group.
  - Sweaty wall: every session photo from the feed.
  - Fit Check wall: outfit photos, posted on purpose. Never prompted, never
    compared side by side, and the app only ever talks about the outfit.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { app } from '#lib/app-state.svelte.ts';
	import FeedFilter from '#lib/components/FeedFilter.svelte';
	import NeonButton from '#lib/components/NeonButton.svelte';
	import Photo from '#lib/components/Photo.svelte';
	import PostActions from '#lib/components/PostActions.svelte';
	import Stripes from '#lib/components/Stripes.svelte';
	import { logs, TYPE_LABELS } from '#lib/logs.svelte.ts';
	import { FIT_LINES } from '#lib/messages.ts';
	import { social, type FitCheck, type Target } from '#lib/social.svelte.ts';
	import { readPicked } from '#lib/video.ts';

	const tab = $derived(page.url.searchParams.get('tab') === 'fit' ? 'fit' : 'sweaty');
	const nameOf = (id: string) => app.members.find((m) => m.user_id === id)?.profile.display_name ?? 'Someone';

	interface Tile {
		key: string;
		path: string;
		title: string;
		caption: string | null;
		target: Target;
		fit?: FitCheck;
		/** Showing from this phone; still on its way to the group. */
		sending?: boolean;
		video?: string | null;
	}

	const sweaty = $derived<Tile[]>(
		logs.activities
			.filter((a) => a.photo_path)
			.map((a) => ({
				key: a.id,
				path: a.photo_path!,
				video: a.video_path,
				title: `${nameOf(a.user_id)} · ${a.minutes} min ${TYPE_LABELS[a.type].toLowerCase()}`,
				caption: a.note,
				target: { kind: 'activity', id: a.id, owner: a.user_id },
				sending: logs.pendingKeys.has(`a:${a.id}`)
			}))
	);
	const fits = $derived<Tile[]>(
		social.fitChecks.map((f) => ({
			key: f.id,
			path: f.photo_path,
			video: f.video_path,
			title: `${nameOf(f.user_id)} · Fit check`,
			caption: f.caption,
			target: { kind: 'fit', id: f.id, owner: f.user_id },
			fit: f,
			sending: f.sending
		}))
	);
	const tiles = $derived(tab === 'fit' ? fits : sweaty);

	let openKey = $state<string | null>(null);
	const open = $derived(tiles.find((t) => t.key === openKey) ?? null);
	let dialog = $state<HTMLDialogElement>();
	$effect(() => {
		if (open && dialog && !dialog.open) dialog.showModal();
		if (!open && dialog?.open) dialog.close();
	});

	// ---- Posting a fit check ------------------------------------------------
	let photo = $state<File | null>(null);
	let video = $state<{ file: File; still: Blob } | null>(null);
	let preview = $state<string | null>(null);
	let caption = $state('');
	let busy = $state(false);
	let error = $state('');
	let toast = $state('');

	async function pick(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		error = '';
		toast = '';
		const got = await readPicked(file);
		if (got.kind === 'problem') {
			error = got.line;
			return;
		}
		photo = got.kind === 'photo' ? got.file : null;
		video = got.kind === 'video' ? { file: got.file, still: got.still } : null;
		preview = URL.createObjectURL(got.kind === 'video' ? got.still : got.file);
	}
	function cancel() {
		photo = null;
		video = null;
		preview = null;
		caption = '';
	}
	async function post(e: SubmitEvent) {
		e.preventDefault();
		if ((!photo && !video) || busy) return;
		busy = true;
		// Close the form straight away: the photo goes on the wall while it uploads.
		const sent = { photo, video, preview, caption };
		cancel();
		const ok = await social.postFitCheck(sent.photo, sent.caption, sent.video);
		busy = false;
		if (!ok) {
			// Bring the form back so nothing is lost.
			({ photo, video, preview, caption } = sent);
			error = "That didn't post. Check your connection and try again.";
			return;
		}
		toast = FIT_LINES[Math.floor(Math.random() * FIT_LINES.length)];
	}
	async function remove(f: FitCheck) {
		openKey = null;
		await social.deleteFitCheck(f);
	}
</script>

<header class="top">
	<h1>The Feed</h1>
</header>
<Stripes />

<FeedFilter current={tab === 'fit' ? 'fit' : 'photos'} />

<main>
	{#if tab === 'fit'}
		{#if preview}
			<form class="panel new" onsubmit={post}>
				<div class="ready">
					<img src={preview} alt="Your fit check, ready to post" />
					{#if video}<span class="label vid">Video</span>{/if}
				</div>
				<input class="input" bind:value={caption} maxlength="280" placeholder="Caption (optional)" aria-label="Caption" />
				{#if error}<p class="error" role="alert">{error}</p>{/if}
				<NeonButton type="submit" disabled={busy}>{busy ? 'Posting' : 'Post it'}</NeonButton>
				<button type="button" class="text-button" onclick={cancel}>Not this one</button>
			</form>
		{:else}
			<label class="add">
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"
					><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg
				>
				Post a fit check
				<input type="file" accept="image/*,video/*" onchange={pick} class="visually-hidden" />
			</label>
			{#if error}<p class="error" role="alert">{error}</p>{/if}
		{/if}
		{#if toast}<p class="toast" aria-live="polite">{toast}</p>{/if}
	{/if}

	{#if tiles.length}
		<ul class="grid">
			{#each tiles as t (t.key)}
				<li>
					<button type="button" onclick={() => (openKey = t.key)} aria-label={`Open ${t.title}`}>
						<Photo path={t.path} video={t.video} square />
						{#if t.sending}<span class="sending">Sending</span>{/if}
					</button>
				</li>
			{/each}
		</ul>
	{:else if tab === 'fit'}
		<div class="panel empty">
			<p class="headline">Blank wall. <span class="glow">Big potential.</span></p>
			<p>Got an outfit that's working? Put it up. Only your group can see it.</p>
		</div>
	{:else}
		<div class="panel empty">
			<p class="headline">No photos <span class="glow">yet.</span></p>
			<p>Add a photo when you log a session and it lands here.</p>
			<a class="text-button" href="/log">Log a session</a>
		</div>
	{/if}
</main>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} onclose={() => (openKey = null)} onclick={(e) => e.target === dialog && (openKey = null)}>
	{#if open}
		<div class="sheet">
			<div class="meta">
				<span>{open.title}</span>
				<button type="button" class="close" aria-label="Close" onclick={() => (openKey = null)}>×</button>
			</div>
			<Photo path={open.path} video={open.video} alt={open.title} />
			{#if open.caption}<p class="caption">{open.caption}</p>{:else}<div class="gap"></div>{/if}
			<PostActions target={open.target} />
			{#if open.fit && open.fit.user_id === app.userId && !open.fit.sending}
				<button type="button" class="text-button take-down" onclick={() => remove(open.fit!)}>Take it down</button>
			{/if}
		</div>
	{/if}
</dialog>

<style>
	.ready {
		position: relative;
		width: 100%;
	}
	.ready img {
		display: block;
		width: 100%;
	}
	.vid {
		position: absolute;
		left: 8px;
		top: 8px;
		padding: 2px 8px;
		background: var(--pink);
		color: var(--bg);
	}
	.top {
		padding: 20px 20px 12px;
	}
	h1 {
		margin: 0;
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 1.375rem;
		text-transform: uppercase;
	}
	main {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 14px 20px 24px;
	}
	.add {
		height: 56px;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		border: 1px dashed var(--muted);
		border-radius: var(--radius-panel);
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.9375rem;
		letter-spacing: 1px;
		text-transform: uppercase;
		cursor: pointer;
	}
	.new {
		display: flex;
		flex-direction: column;
		gap: 12px;
		align-items: center;
	}
	.new img {
		width: 100%;
		max-height: 360px;
		object-fit: contain;
		border-radius: 10px;
	}
	.new .input {
		width: 100%;
	}
	.toast {
		margin: 0;
		text-align: center;
		color: var(--yellow);
		font-weight: 600;
	}
	.grid {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 4px;
	}
	.sending {
		position: absolute;
		left: 4px;
		bottom: 4px;
		padding: 2px 6px;
		border-radius: 4px;
		background: rgba(5, 4, 12, 0.8);
		color: var(--yellow);
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.6875rem;
		letter-spacing: 1px;
		text-transform: uppercase;
	}
	.grid button {
		position: relative;
		display: block;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}
	.empty {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	p {
		margin: 0;
	}
	dialog {
		width: min(440px, calc(100vw - 24px));
		max-height: calc(100dvh - 48px);
		padding: 0;
		border: 1px solid var(--line);
		border-radius: var(--radius-panel);
		background: var(--panel);
		color: var(--text);
		overflow-y: auto;
	}
	dialog::backdrop {
		background: rgba(5, 4, 12, 0.85);
	}
	.meta {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 4px 4px 4px 14px;
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.8125rem;
		letter-spacing: 1.5px;
		text-transform: uppercase;
	}
	.close {
		width: var(--tap);
		height: var(--tap);
		border: 0;
		background: none;
		color: var(--text);
		font-size: 1.5rem;
		cursor: pointer;
	}
	.caption {
		padding: 12px 14px;
		color: #cfc6f0;
		overflow-wrap: anywhere;
	}
	.gap {
		height: 12px;
	}
	.take-down {
		display: block;
		margin: 0 auto 12px;
		color: var(--muted);
	}
</style>

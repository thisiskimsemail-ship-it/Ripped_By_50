<!-- Group chat: the running conversation, newest at the bottom, with a box to write in. -->
<script lang="ts">
	import { scroller } from '#lib/scroller.ts';
	import EmojiText from '#lib/components/EmojiText.svelte';
	import { onMount, tick } from 'svelte';
	import { app } from '#lib/app-state.svelte.ts';
	import { chat, type Message } from '#lib/chat.svelte.ts';
	import { COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Likes from '#lib/components/Likes.svelte';
	import Photo from '#lib/components/Photo.svelte';
	import Screen from '#lib/components/Screen.svelte';
	import { localDateOf } from '#lib/core/dates.ts';
	import { readPicked } from '#lib/video.ts';

	let draft = $state('');
	let photo = $state<File | null>(null);
	let video = $state<{ file: File; still: Blob } | null>(null);
	let mediaNote = $state('');
	let preview = $state<string | null>(null);
	let sending = $state(false);
	let failed = $state(false);

	const zone = $derived(app.profile?.time_zone ?? undefined);
	const member = (id: string | null) => app.members.find((m) => m.user_id === id)?.profile;
	const nameOf = (id: string | null) => (!id ? COACH_NAME : id === app.userId ? 'You' : (member(id)?.display_name ?? 'Someone'));

	const dayOf = (m: Message) => localDateOf(new Date(m.created_at), zone);
	const today = $derived(localDateOf(new Date(), zone));
	function dayLabel(day: string) {
		if (day === today) return 'Today';
		return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
	}
	const timeOf = (m: Message) => new Date(m.created_at).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: zone });

	// Open at the latest message (Kim, 19 Dec 2026), with a "New" line above
	// anything you haven't read. Photos and videos load after the text and
	// push the page longer, so the chat stays pinned to the bottom until you
	// scroll up yourself. New messages scroll into view while you're near the
	// bottom. Everything is marked read while the chat is on screen.
	let seen = 0;
	let placed = false;
	let pinned = true;
	let newFrom = $state<string | null>(null);
	/** The message whose emoji likes are open. */
	let picking = $state<string | null>(null);
	const toBottom = () => {
		const el = scroller();
		el.scrollTo({ top: el.scrollHeight });
	};
	const nearBottom = () => {
		const el = scroller();
		return el.scrollHeight - el.clientHeight - el.scrollTop < 160;
	};
	$effect(() => {
		const count = chat.messages.length;
		if (!chat.loaded) return;
		if (!placed) {
			placed = true;
			seen = count;
			const read = chat.lastRead;
			newFrom = read ? (chat.messages.find((m) => m.user_id !== app.userId && m.created_at > read)?.id ?? null) : null;
			void tick().then(toBottom);
		} else if (count !== seen) {
			const mine = chat.messages[count - 1]?.user_id === app.userId;
			seen = count;
			if (pinned || mine || nearBottom()) void tick().then(toBottom);
		}
		if (document.visibilityState === 'visible' && (chat.unread > 0 || !chat.lastRead)) void chat.markRead();
	});
	onMount(() => {
		// Keep to the bottom while pictures load, until a finger or wheel moves the page.
		const grow = new ResizeObserver(() => pinned && picking === null && toBottom());
		for (const child of scroller().children) grow.observe(child);
		const letGo = () => (pinned = false);
		window.addEventListener('touchmove', letGo, { passive: true, once: true });
		window.addEventListener('wheel', letGo, { passive: true, once: true });
		const stop = setTimeout(letGo, 8000);
		return () => {
			grow.disconnect();
			clearTimeout(stop);
			window.removeEventListener('touchmove', letGo);
			window.removeEventListener('wheel', letGo);
		};
	});

	async function pick(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0] ?? null;
		input.value = '';
		if (!file) return;
		mediaNote = '';
		const got = await readPicked(file);
		if (got.kind === 'problem') {
			mediaNote = got.line;
			return;
		}
		dropPhoto();
		photo = got.kind === 'photo' ? got.file : null;
		video = got.kind === 'video' ? { file: got.file, still: got.still } : null;
		preview = URL.createObjectURL(got.kind === 'video' ? got.still : got.file);
	}
	function dropPhoto() {
		if (preview) URL.revokeObjectURL(preview);
		photo = null;
		video = null;
		preview = null;
	}

	async function send(e: SubmitEvent) {
		e.preventDefault();
		if (sending || (!draft.trim() && !photo && !video)) return;
		sending = true;
		failed = !(await chat.send(draft, photo, video));
		if (!failed) {
			draft = '';
			dropPhoto();
		}
		sending = false;
	}
</script>

<Screen title="Chat">
	<div class="list" aria-live="polite">
		{#if !chat.loaded}
			<p class="empty">Loading…</p>
		{:else if !chat.messages.length}
			<p class="empty">Quiet in here. Say hello, name a time for a walk, or ask Chet how the week's going.</p>
		{/if}
		{#each chat.messages as m, i (m.id)}
			{@const mine = m.user_id === app.userId}
			{@const prev = chat.messages[i - 1]}
			{#if !prev || dayOf(prev) !== dayOf(m)}
				<p class="day label">{dayLabel(dayOf(m))}</p>
			{/if}
			{#if m.id === newFrom}<p class="new-line label" id="new-line">New</p>{/if}
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
			<article
				class="msg"
				class:mine
				class:coach={m.coach}
				onmouseenter={() => !mine && (picking = m.id)}
				onmouseleave={() => picking === m.id && (picking = null)}
				onclick={(e) => !mine && !(e.target as HTMLElement).closest('button, video') && (picking = picking === m.id ? null : m.id)}
			>
				{#if m.coach}<a class="chet-link" href="/chet" aria-label="Meet Chet"><img class="chet" src={COACH_PHOTO} alt="" width="32" height="32" /></a>{:else if !mine}<Avatar name={nameOf(m.user_id)} path={member(m.user_id)?.photo_path ?? null} size={32} />{/if}
				<div class="bubble">
					<p class="meta">
						<strong>{nameOf(m.user_id)}</strong>
						<span>{timeOf(m)}</span>
						{#if mine}
							<button type="button" class="del" aria-label="Delete your message" onclick={() => chat.delete(m)}>×</button>
						{/if}
					</p>
					{#if m.photo_path}<Photo path={m.photo_path} video={m.video_path} alt={`${m.video_path ? 'Video' : 'Photo'} from ${nameOf(m.user_id)}`} />{/if}
					{#if m.body}<p class="body"><EmojiText text={m.body} /></p>{/if}
					<Likes target={{ kind: 'message', id: m.id, owner: m.user_id ?? app.userId ?? '' }} open={picking === m.id} own={mine} onpicked={() => (picking = null)} />
				</div>
			</article>
		{/each}
		{#if chat.chetThinking}<p class="thinking label" role="status">{COACH_NAME} is on it…</p>{/if}
	</div>
</Screen>

<form class="composer" onsubmit={send}>
	{#if preview}
		<div class="attached">
			<img src={preview} alt="Ready to send" />
			<button type="button" class="text-button" onclick={dropPhoto}>{video ? 'Remove video' : 'Remove photo'}</button>
		</div>
	{/if}
	{#if mediaNote}<p class="note">{mediaNote}</p>{/if}
	{#if chat.chetNote}<p class="note">{chat.chetNote}</p>{/if}
	{#if failed}<p class="error" role="alert">That didn't send. Check your connection and try again.</p>{/if}
	<div class="row">
		<label class="attach" aria-label="Add a photo or video">
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"
				><path d="M4 7h3l2-3h6l2 3h3v13H4z" /><circle cx="12" cy="13" r="4" /></svg
			>
			<input class="visually-hidden" type="file" accept="image/*,video/*" onchange={pick} />
		</label>
		<input class="input" bind:value={draft} maxlength="1000" placeholder="Message the group, or ask Chet…" aria-label="Message the group" enterkeyhint="send" autocomplete="off" />
		<button type="submit" class="send" disabled={sending || (!draft.trim() && !photo && !video)}>{sending ? '…' : 'Send'}</button>
	</div>
</form>

<style>
	.new-line {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 4px 0 0;
		color: var(--pink);
		scroll-margin-top: 88px;
	}
	.new-line::before,
	.new-line::after {
		content: '';
		flex: 1;
		border-top: 1px solid var(--pink);
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.empty {
		margin: 24px 0;
		color: var(--muted);
		text-align: center;
	}
	.day {
		margin: 8px 0 0;
		text-align: center;
	}
	.msg {
		display: flex;
		align-items: flex-end;
		gap: 8px;
		max-width: 88%;
	}
	.msg.mine {
		align-self: flex-end;
	}
	.bubble {
		min-width: 0;
		border: 1px solid var(--line);
		border-left: 3px solid var(--cyan);
		background: var(--panel);
		overflow: hidden;
	}
	.chet {
		flex: none;
		width: 32px;
		height: 32px;
		border-radius: 50%;
		object-fit: cover;
		border: 1px solid var(--cyan);
	}
	.coach .bubble {
		border-left-color: var(--yellow);
	}
	.coach .meta strong {
		color: var(--yellow);
	}
	.thinking {
		margin: 0;
		color: var(--yellow);
	}
	.note {
		margin: 0 0 8px;
		color: var(--muted);
		font-size: 0.875rem;
	}
	.mine .bubble {
		border-left: 1px solid var(--line);
		border-right: 3px solid var(--pink);
	}
	.meta {
		display: flex;
		align-items: baseline;
		gap: 8px;
		margin: 0;
		padding: 8px 12px 0;
		font-family: var(--font-label);
		font-size: 0.75rem;
		letter-spacing: 1px;
		text-transform: uppercase;
		color: var(--muted);
	}
	.meta strong {
		color: var(--cyan);
	}
	.mine .meta strong {
		color: var(--pink);
	}
	.body {
		margin: 0;
		padding: 4px 12px 10px;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.bubble :global(.photo) {
		margin-top: 8px;
		width: min(64vw, 280px);
	}
	.del {
		margin-left: auto;
		border: 0;
		background: none;
		color: var(--muted);
		font-size: 1.125rem;
		line-height: 1;
		padding: 0 4px;
		cursor: pointer;
	}
	.composer {
		position: sticky;
		bottom: 0;
		z-index: 4;
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 10px 14px;
		border-top: 1px solid var(--line);
		background: var(--bg);
	}
	.row {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.row .input {
		flex: 1;
		min-width: 0;
	}
	.attach {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--tap);
		height: var(--tap);
		color: var(--cyan);
		cursor: pointer;
	}
	.send {
		height: var(--tap);
		padding: 0 18px;
		border: 0;
		border-radius: 999px;
		background: var(--pink);
		color: var(--bg);
		font-family: var(--font-head);
		font-size: 0.875rem;
		text-transform: uppercase;
		cursor: pointer;
	}
	.send:disabled {
		opacity: 0.4;
	}
	.attached {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.attached img {
		width: 56px;
		height: 56px;
		object-fit: cover;
		border: 1px solid var(--line);
	}
	.error {
		margin: 0;
	}
</style>

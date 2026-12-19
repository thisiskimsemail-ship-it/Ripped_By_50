<!-- Reactions and comments under a post (a session, check-in or fit check). -->
<script lang="ts">
	import EmojiText from '#lib/components/EmojiText.svelte';
	import { app } from '#lib/app-state.svelte.ts';
	import { COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Likes from '#lib/components/Likes.svelte';
	import { REACTION_EMOJI, REACTION_KINDS, REACTION_LABELS, social, targetKey, type Target } from '#lib/social.svelte.ts';

	let { target }: { target: Target } = $props();

	const reactions = $derived(social.reactionsByTarget.get(targetKey(target)) ?? []);
	const comments = $derived(social.commentsByTarget.get(targetKey(target)) ?? []);
	let draft = $state('');
	let sending = $state(false);
	let failed = $state(false);
	/** The comment whose emoji picker is open. */
	let picking = $state<string | null>(null);


	const photoOf = (id: string | null) => app.members.find((m) => m.user_id === id)?.profile.photo_path ?? null;
	const nameOf = (id: string | null) => (!id ? COACH_NAME : id === app.userId ? 'You' : (app.members.find((m) => m.user_id === id)?.profile.display_name ?? 'Someone'));

	async function send(e: SubmitEvent) {
		e.preventDefault();
		if (sending || !draft.trim()) return;
		sending = true;
		failed = !(await social.addComment(target, draft));
		if (!failed) draft = '';
		sending = false;
	}
</script>

<div class="actions">
	{#each REACTION_KINDS as kind (kind)}
		{@const who = reactions.filter((r) => r.kind === kind)}
		{@const mine = who.some((r) => r.user_id === app.userId)}
		<button
			type="button"
			class="react"
			class:on={mine}
			aria-pressed={mine}
			aria-label={`${REACTION_LABELS[kind]}${who.length ? `, ${who.length}` : ''}`}
			onclick={() => social.toggleReaction(target, kind)}
		>
			<span class="emoji" aria-hidden="true"><EmojiText text={REACTION_EMOJI[kind]} /></span>
			{#if who.length}<span>{who.length}</span>{/if}
		</button>
	{/each}
</div>

<div class="thread">
	{#if comments.length}
		<h3 class="label">{comments.length === 1 ? '1 comment' : `${comments.length} comments`}</h3>
	{/if}
	{#each comments as c (c.id)}
		{@const mineToo = c.user_id === app.userId}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div
			class="comment"
			class:coach={c.coach}
			class:open={picking === c.id}
			onmouseenter={() => !mineToo && (picking = c.id)}
			onmouseleave={() => picking === c.id && (picking = null)}
			onclick={(e) => !mineToo && !(e.target as HTMLElement).closest('button') && (picking = picking === c.id ? null : c.id)}
		>
			{#if c.coach}<a class="chet-link" href="/chet" aria-label="Meet Chet"><img class="chet" src={COACH_PHOTO} alt="" width="28" height="28" /></a>{:else}<Avatar name={nameOf(c.user_id)} path={photoOf(c.user_id)} size={28} />{/if}
			<div class="body">
				<p>
					<strong>{nameOf(c.user_id)}</strong>
					<EmojiText text={c.body} />
				</p>
				<Likes target={{ kind: 'comment', id: c.id, owner: target.owner }} open={picking === c.id} own={mineToo} onpicked={() => (picking = null)} />
			</div>
			{#if c.user_id && c.user_id === app.userId}
				<button type="button" class="del" aria-label="Delete your comment" onclick={() => social.deleteComment(c.id)}>×</button>
			{/if}
		</div>
	{/each}
	<form onsubmit={send}>
		<input class="input" bind:value={draft} maxlength="500" placeholder="Add a comment…" aria-label="Add a comment" enterkeyhint="send" />
		<button type="submit" class="send" disabled={sending || !draft.trim()}>Send</button>
	</form>
	{#if failed}<p class="error" role="alert">That didn't send. Check your connection and try again.</p>{/if}
</div>

<style>
	/* All nine on one row, even on a small phone. */
	.actions {
		display: grid;
		grid-template-columns: repeat(9, minmax(0, 1fr));
		gap: 4px;
		padding: 0 14px 12px;
	}
	.react {
		height: 36px;
		min-width: 0;
		padding: 0 2px;
		justify-content: center;
		display: inline-flex;
		align-items: center;
		gap: 2px;
		border: 1px solid var(--muted);
		background: transparent;
		color: var(--text);
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.9375rem;
		letter-spacing: 1px;
		text-transform: uppercase;
		cursor: pointer;
	}
	.emoji {
		font-size: 1.0625rem;
		line-height: 1;
	}
	.react span:not(.emoji) {
		font-size: 0.8125rem;
		letter-spacing: 0;
	}
	.body {
		flex: 1;
		min-width: 0;
	}
	.comment.open {
		cursor: default;
	}
	.comment {
		cursor: pointer;
	}
	.react.on {
		border-color: var(--pink);
		background: var(--pink);
		color: var(--bg);
	}
	.thread {
		border-top: 1px solid var(--line);
		padding: 10px 14px 12px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	h3 {
		margin: 0;
	}
	.comment {
		display: flex;
		align-items: flex-start;
		gap: 8px;
	}
	.comment p {
		margin: 0;
		padding-top: 3px;
		font-size: 0.9375rem;
		overflow-wrap: anywhere;
	}
	.comment strong {
		font-family: var(--font-label);
		font-weight: 700;
		letter-spacing: 1px;
		text-transform: uppercase;
		color: var(--cyan);
		margin-right: 6px;
	}
	.chet {
		flex: none;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		object-fit: cover;
		border: 1px solid var(--cyan);
	}
	.comment.coach strong {
		color: var(--yellow);
	}
	.del {
		border: 0;
		background: none;
		color: var(--muted);
		font-size: 1.125rem;
		line-height: 1;
		padding: 4px 6px;
		cursor: pointer;
	}
	form {
		display: flex;
		gap: 8px;
	}
	form .input {
		flex: 1;
		min-width: 0;
	}
	.send {
		padding: 0 16px;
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
	.error {
		margin: 0;
	}
</style>

<!-- Reactions and comments under a post (a session, check-in or fit check). -->
<script lang="ts">
	import { app } from '#lib/app-state.svelte.ts';
	import { COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import { REACTION_EMOJI, REACTION_KINDS, REACTION_LABELS, social, targetKey, type Target } from '#lib/social.svelte.ts';

	let { target }: { target: Target } = $props();

	const reactions = $derived(social.reactionsByTarget.get(targetKey(target)) ?? []);
	const comments = $derived(social.commentsByTarget.get(targetKey(target)) ?? []);
	let draft = $state('');
	let sending = $state(false);
	let failed = $state(false);
	/** The comment whose emoji picker is open. */
	let picking = $state<string | null>(null);

	const likesOn = (id: string) => social.reactionsByTarget.get(targetKey({ kind: 'comment', id })) ?? [];
	function like(id: string, kind: (typeof REACTION_KINDS)[number]) {
		void social.toggleReaction({ kind: 'comment', id, owner: target.owner }, kind);
		picking = null;
	}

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
			<span class="emoji" aria-hidden="true">{REACTION_EMOJI[kind]}</span>
			{#if who.length}<span>{who.length}</span>{/if}
		</button>
	{/each}
</div>

<div class="thread">
	{#if comments.length}
		<h3 class="label">{comments.length === 1 ? '1 comment' : `${comments.length} comments`}</h3>
	{/if}
	{#each comments as c (c.id)}
		{@const likes = likesOn(c.id)}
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
			{#if c.coach}<img class="chet" src={COACH_PHOTO} alt="" width="28" height="28" />{:else}<Avatar name={nameOf(c.user_id)} path={photoOf(c.user_id)} size={28} />{/if}
			<div class="body">
				<p>
					<strong>{nameOf(c.user_id)}</strong>
					{c.body}
				</p>
				{#if likes.length || picking === c.id}
					<div class="likes">
						{#each REACTION_KINDS.filter((k) => likes.some((r) => r.kind === k)) as kind (kind)}
							{@const who = likes.filter((r) => r.kind === kind)}
							{@const mine = who.some((r) => r.user_id === app.userId)}
							<button
								type="button"
								class="chip"
								class:on={mine}
								aria-pressed={mine}
								aria-label={`${REACTION_LABELS[kind]}, ${who.length}`}
								disabled={mineToo}
								onclick={() => like(c.id, kind)}><span aria-hidden="true">{REACTION_EMOJI[kind]}</span>{who.length > 1 ? who.length : ''}</button
							>
						{/each}
						{#if picking === c.id && !mineToo}
							<span class="picker">
								{#each REACTION_KINDS.filter((k) => !likes.some((r) => r.kind === k && r.user_id === app.userId)) as kind (kind)}
									<button type="button" class="pick" aria-label={REACTION_LABELS[kind]} onclick={() => like(c.id, kind)}>{REACTION_EMOJI[kind]}</button>
								{/each}
							</span>
						{/if}
					</div>
				{/if}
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
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		padding: 0 14px 12px;
	}
	.react {
		height: 36px;
		min-width: 38px;
		padding: 0 7px;
		justify-content: center;
		display: inline-flex;
		align-items: center;
		gap: 6px;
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
		font-size: 1.125rem;
		line-height: 1;
	}
	.body {
		flex: 1;
		min-width: 0;
	}
	.likes {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px;
		margin-top: 4px;
	}
	.chip,
	.pick {
		min-width: 36px;
		height: 32px;
		padding: 0 8px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: transparent;
		color: var(--text);
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.875rem;
		cursor: pointer;
	}
	.chip.on {
		border-color: var(--pink);
		background: rgba(255, 46, 136, 0.18);
	}
	.chip:disabled {
		cursor: default;
		opacity: 1;
	}
	.pick {
		font-size: 1.125rem;
		border-color: var(--cyan);
	}
	.picker {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 4px;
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

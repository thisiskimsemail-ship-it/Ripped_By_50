<!-- Reactions and comments under a post (a session, check-in or fit check). -->
<script lang="ts">
	import { app } from '#lib/app-state.svelte.ts';
	import { REACTION_KINDS, REACTION_LABELS, social, targetKey, type Target } from '#lib/social.svelte.ts';

	let { target }: { target: Target } = $props();

	const reactions = $derived(social.reactionsByTarget.get(targetKey(target)) ?? []);
	const comments = $derived(social.commentsByTarget.get(targetKey(target)) ?? []);
	let open = $state(false);
	let draft = $state('');
	let sending = $state(false);
	let failed = $state(false);

	const nameOf = (id: string) => (id === app.userId ? 'You' : (app.members.find((m) => m.user_id === id)?.profile.display_name ?? 'Someone'));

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
			{#if kind === 'fire'}
				<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"
					><path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z" /></svg
				>
			{:else}
				{REACTION_LABELS[kind]}
			{/if}
			{#if who.length}<span>{who.length}</span>{/if}
		</button>
	{/each}
	<button type="button" class="react" aria-expanded={open} onclick={() => (open = !open)}>
		Reply{#if comments.length}<span>{comments.length}</span>{/if}
	</button>
</div>

{#if comments.length || open}
	<div class="thread">
		{#each comments as c (c.id)}
			<p class="comment">
				<strong>{nameOf(c.user_id)}</strong>
				{c.body}
				{#if c.user_id === app.userId}
					<button type="button" class="del" aria-label="Delete your comment" onclick={() => social.deleteComment(c.id)}>×</button>
				{/if}
			</p>
		{/each}
		{#if open}
			<form onsubmit={send}>
				<!-- svelte-ignore a11y_autofocus -->
				<input class="input" bind:value={draft} maxlength="500" placeholder="Say something nice. Or cheeky." aria-label="Your comment" autofocus />
				<button type="submit" class="send" disabled={sending || !draft.trim()}>Send</button>
			</form>
			{#if failed}<p class="error">That didn't send. Check your connection and try again.</p>{/if}
		{/if}
	</div>
{/if}

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		padding: 0 14px 12px;
	}
	.react {
		height: 36px;
		padding: 0 12px;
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
	.comment {
		margin: 0;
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
	.del {
		border: 0;
		background: none;
		color: var(--muted);
		font-size: 1.125rem;
		line-height: 1;
		padding: 0 6px;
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

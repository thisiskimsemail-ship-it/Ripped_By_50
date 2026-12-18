<!--
  Emoji likes on a comment or a chat message (Kim, 19 Dec 2026). The likes
  given so far show as small chips with a count. While `open`, the eight emoji
  show too: the parent opens it on hover (computer) or a tap (phone). You
  can't like your own words.
-->
<script lang="ts">
	import EmojiText from '#lib/components/EmojiText.svelte';
	import { app } from '#lib/app-state.svelte.ts';
	import { REACTION_EMOJI, REACTION_KINDS, REACTION_LABELS, social, targetKey, type ReactionKind, type Target } from '#lib/social.svelte.ts';

	let { target, open = false, own = false, onpicked }: { target: Target; open?: boolean; own?: boolean; onpicked?: () => void } = $props();

	const likes = $derived(social.reactionsByTarget.get(targetKey(target)) ?? []);
	const used = $derived(REACTION_KINDS.filter((k) => likes.some((r) => r.kind === k)));
	const mineOf = (k: ReactionKind) => likes.some((r) => r.kind === k && r.user_id === app.userId);

	function like(kind: ReactionKind) {
		void social.toggleReaction(target, kind);
		onpicked?.();
	}
</script>

{#if used.length || (open && !own)}
	<div class="likes">
		{#each used as kind (kind)}
			{@const count = likes.filter((r) => r.kind === kind).length}
			<button
				type="button"
				class="chip"
				class:on={mineOf(kind)}
				aria-pressed={mineOf(kind)}
				aria-label={`${REACTION_LABELS[kind]}, ${count}`}
				disabled={own}
				onclick={() => like(kind)}><span aria-hidden="true"><EmojiText text={REACTION_EMOJI[kind]} /></span>{count > 1 ? count : ''}</button
			>
		{/each}
		{#if open && !own}
			{#each REACTION_KINDS.filter((k) => !mineOf(k)) as kind (kind)}
				<button type="button" class="pick" aria-label={REACTION_LABELS[kind]} onclick={() => like(kind)}><EmojiText text={REACTION_EMOJI[kind]} /></button>
			{/each}
		{/if}
	</div>
{/if}

<style>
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
		background: var(--bg);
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
	}
	.pick {
		font-size: 1.125rem;
		border-color: var(--cyan);
	}
</style>

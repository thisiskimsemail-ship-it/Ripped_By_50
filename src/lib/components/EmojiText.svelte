<!--
  Text with the group's rooster (🐓) shown as Kim's own picture
  (static/coach/rooster.png, 19 Dec 2026) instead of the phone's emoji.
  Used for chat, comments, Chet's lines and the rooster reaction. Everything
  else is plain text. Phone notifications can't show pictures, so they keep
  the 🐓 character.
-->
<script lang="ts">
	let { text }: { text: string } = $props();
	const parts = $derived(text.split(/(\u{1F413}\u{FE0F}?)/u));
</script>

{#each parts as part, i (i)}{#if i % 2}<img class="rooster" src="/coach/rooster.png" alt="🐓" width="20" height="20" />{:else}{part}{/if}{/each}

<style>
	.rooster {
		display: inline-block;
		width: 1.25em;
		height: 1.25em;
		vertical-align: -0.25em;
		margin: 0 0.05em;
	}
</style>

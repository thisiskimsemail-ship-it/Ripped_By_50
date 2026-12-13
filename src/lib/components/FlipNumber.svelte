<!-- A number on flip tiles, one digit per tile. Screen readers get the plain number. -->
<script lang="ts">
	import FlipTile from './FlipTile.svelte';

	let {
		value,
		digits = 2,
		size = 64,
		label = ''
	}: { value: number; digits?: number; size?: number; label?: string } = $props();

	const chars = $derived(String(Math.max(0, Math.floor(value))).padStart(digits, '0').split(''));
</script>

<span class="flip-number" role="img" aria-label={label ? `${value} ${label}` : String(value)}>
	{#each chars as ch, i (chars.length - i)}
		<FlipTile value={ch} {size} />
	{/each}
</span>

<style>
	.flip-number {
		display: inline-flex;
		gap: 8px;
	}
</style>

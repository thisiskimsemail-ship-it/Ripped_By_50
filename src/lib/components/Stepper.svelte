<!-- A number on flip tiles with – and + buttons either side. -->
<script lang="ts">
	import FlipNumber from './FlipNumber.svelte';

	let {
		value = $bindable(),
		min = 0,
		max = 99,
		label,
		size = 48
	}: { value: number; min?: number; max?: number; label: string; size?: number } = $props();
</script>

<div class="stepper" role="group" aria-label={label}>
	<button type="button" onclick={() => (value = Math.max(min, value - 1))} disabled={value <= min} aria-label="Less">–</button>
	<FlipNumber {value} digits={max > 9 ? 2 : 1} {size} {label} />
	<button type="button" onclick={() => (value = Math.min(max, value + 1))} disabled={value >= max} aria-label="More">+</button>
</div>

<style>
	.stepper {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	button {
		width: 48px;
		height: 48px;
		border-radius: 50%;
		border: 1px solid var(--line);
		background: var(--panel);
		color: var(--cyan);
		font-family: var(--font-head);
		font-size: 1.5rem;
		line-height: 1;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.35;
		cursor: default;
	}
</style>

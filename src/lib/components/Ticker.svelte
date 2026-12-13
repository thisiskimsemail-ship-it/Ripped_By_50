<!-- The "Breaking" band under the header: a pink tag, then scrolling news. -->
<script lang="ts">
	let { items }: { items: string[] } = $props();
	const text = $derived(items.join('  ·  '));
</script>

<div class="ticker">
	<span class="tag">Breaking</span>
	<div class="track" aria-live="off">
		<span class="scroll">{text}<span aria-hidden="true">&nbsp;&nbsp;·&nbsp;&nbsp;{text}</span></span>
	</div>
</div>

<style>
	.ticker {
		display: flex;
		align-items: center;
		gap: 10px;
		background: var(--board);
		padding: 8px 16px;
		overflow: hidden;
	}
	.tag {
		flex: none;
		background: var(--pink);
		color: var(--bg);
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.75rem;
		letter-spacing: 2px;
		text-transform: uppercase;
		padding: 2px 8px;
		border-radius: var(--radius-tag);
	}
	.track {
		overflow: hidden;
		white-space: nowrap;
		flex: 1;
	}
	.scroll {
		display: inline-block;
		font-family: var(--font-label);
		font-weight: 600;
		font-size: 0.875rem;
		letter-spacing: 1.5px;
		text-transform: uppercase;
		color: var(--text);
		animation: crawl 22s linear infinite;
	}
	@keyframes crawl {
		from {
			transform: translateX(0);
		}
		to {
			transform: translateX(-50%);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.scroll {
			animation: none;
			white-space: normal;
		}
	}
</style>

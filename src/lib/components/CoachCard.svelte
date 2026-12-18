<!-- Coach Chet's line of the day, shown on Home. -->
<script lang="ts">
	import EmojiText from '#lib/components/EmojiText.svelte';
	import { COACH_NAME, COACH_PHOTO, coachLine, type DayStatus } from '#lib/coach.ts';

	// `ai` is a line the AI wrote for today, if there is one. Otherwise a written line.
	let { status, gentle, date, ai = null }: { status: DayStatus; gentle: boolean; date: string; ai?: string | null } = $props();
	const line = $derived(ai ?? coachLine({ status, gentle, date }));
</script>

<section class="coach" aria-label={`A word from ${COACH_NAME}`}>
	<a href="/chet" aria-label="Meet Chet"><img src={COACH_PHOTO} alt="" width="64" height="64" /></a>
	<div>
		<h2 class="label">{COACH_NAME}</h2>
		<p><EmojiText text={line} /></p>
	</div>
</section>

<style>
	a[href='/chet'] {
		flex: none;
		display: block;
		line-height: 0;
		border-radius: 50%;
	}
	.coach {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 12px 14px;
		border: 1px solid var(--line);
		border-left: 3px solid var(--yellow);
		background: var(--panel);
	}
	img {
		flex: none;
		width: 64px;
		height: 64px;
		border-radius: 50%;
		object-fit: cover;
		border: 2px solid var(--cyan);
		box-shadow: var(--glow-cyan);
	}
	h2 {
		margin: 0 0 2px;
		color: var(--yellow);
	}
	p {
		margin: 0;
		font-weight: 600;
	}
</style>

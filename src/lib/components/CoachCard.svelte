<!-- Coach Chet's line of the day, shown on Home. -->
<script lang="ts">
	import { COACH_NAME, COACH_PHOTO, coachLine, type DayStatus } from '#lib/coach.ts';

	let { status, gentle, date }: { status: DayStatus; gentle: boolean; date: string } = $props();
	const line = $derived(coachLine({ status, gentle, date }));
</script>

<section class="coach" aria-label={`A word from ${COACH_NAME}`}>
	<img src={COACH_PHOTO} alt="" width="64" height="64" />
	<div>
		<h2 class="label">{COACH_NAME}</h2>
		<p>{line}</p>
	</div>
</section>

<style>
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

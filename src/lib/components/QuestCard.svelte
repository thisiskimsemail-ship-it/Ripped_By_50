<!-- This week's side quest from Coach Chet, with everyone's progress. -->
<script lang="ts">
	import { COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import type { QuestProgress } from '#lib/core/quests.ts';
	import type { Quest } from '../../../supabase/functions/_shared/quests.ts';

	let {
		quest,
		week,
		progress,
		solo,
		nameOf
	}: { quest: Quest; week: number; progress: QuestProgress; solo: boolean; nameOf: (id: string) => string } = $props();
</script>

<section class="quest" class:done={progress.done} aria-label={`Side quest: ${quest.name}`}>
	<div class="head">
		<span class="label">Side quest · Week {week}</span>
		<span class="links"><a class="label link" href="/badges">Badges</a><a class="label link" href="/quests">Quest log</a></span>
	</div>
	<h2>{quest.name}</h2>
	<p class="task">{solo ? quest.taskSolo : quest.task}</p>

	<ul>
		{#each progress.parts as p (p.who)}
			<li>
				<span class="who">{p.who === 'team' ? (solo ? 'You' : 'Together') : nameOf(p.who)}</span>
				<span class="bar" role="progressbar" aria-valuenow={p.have} aria-valuemin={0} aria-valuemax={p.need}>
					<span style="width: {(p.have / p.need) * 100}%"></span>
				</span>
				<span class="count">{p.have} of {p.need}</span>
			</li>
		{/each}
	</ul>

	<div class="chet">
		<a class="chet-link" href="/chet" aria-label="Meet Chet"><img src={COACH_PHOTO} alt="" width="40" height="40" /></a>
		<p><span class="label">{COACH_NAME}</span>{progress.done ? quest.done : quest.intro}</p>
	</div>
</section>

<style>
	.quest {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 16px;
		border: 1px solid var(--cyan);
		border-radius: var(--radius-panel);
		background: var(--panel);
	}
	.quest.done {
		border-color: var(--yellow);
		box-shadow: var(--glow-yellow);
	}
	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}
	.head .label:first-child {
		color: var(--cyan);
	}
	.done .head .label:first-child {
		color: var(--yellow);
	}
	.links {
		display: flex;
		gap: 14px;
	}
	.link {
		text-decoration: none;
		color: var(--muted);
	}
	h2 {
		margin: 0;
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 1.375rem;
		line-height: 1.1;
		text-transform: uppercase;
	}
	p {
		margin: 0;
	}
	ul {
		list-style: none;
		margin: 2px 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	li {
		display: grid;
		grid-template-columns: minmax(0, 5.5rem) 1fr auto;
		align-items: center;
		gap: 10px;
	}
	.who {
		font-weight: 600;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.bar {
		height: 10px;
		border-radius: 999px;
		background: var(--board);
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		border-radius: 999px;
		background: var(--cyan);
	}
	.done .bar span {
		background: var(--yellow);
	}
	.count {
		font-size: 0.8125rem;
		color: var(--muted);
		white-space: nowrap;
	}
	.chet {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.chet img {
		flex: none;
		width: 40px;
		height: 40px;
		border-radius: 50%;
		object-fit: cover;
		box-shadow: 0 0 0 2px var(--pink);
	}
	.chet p {
		display: flex;
		flex-direction: column;
		font-size: 0.9375rem;
	}
	.chet .label {
		color: var(--yellow);
	}
</style>

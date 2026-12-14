<!--
  The Feed: everyone's sessions (photos shown large), check-ins as mini
  scoreboards, fit checks, and pink "Breaking" banners for streak milestones.
  Newest first. Updates live when a friend posts.
-->
<script lang="ts">
	import { app } from '#lib/app-state.svelte.ts';
	import FeedFilter from '#lib/components/FeedFilter.svelte';
	import Photo from '#lib/components/Photo.svelte';
	import PostActions from '#lib/components/PostActions.svelte';
	import Stripes from '#lib/components/Stripes.svelte';
	import { addDays, localDateOf, type LocalDate } from '#lib/core/dates.ts';
	import { computeStreak, milestoneHits } from '#lib/core/streak.ts';
	import { logs, TYPE_LABELS, type Activity, type CheckIn } from '#lib/logs.svelte.ts';
	import { MILESTONE_LINES } from '#lib/messages.ts';
	import { social, type FitCheck } from '#lib/social.svelte.ts';

	const today = $derived(localDateOf(new Date(), app.profile?.time_zone));
	const nameOf = (id: string) => app.members.find((m) => m.user_id === id)?.profile.display_name ?? 'Someone';

	type Item =
		| { kind: 'activity'; key: string; at: string; a: Activity }
		| { kind: 'checkin'; key: string; at: string; c: CheckIn; minutes: number }
		| { kind: 'fit'; key: string; at: string; f: FitCheck }
		| { kind: 'milestone'; key: string; at: string; who: string; days: number };

	const NUMBER_WORDS: Record<number, string> = { 7: 'seven', 14: 'fourteen', 30: 'thirty', 50: 'fifty', 100: 'one hundred' };

	/** The days on which someone's streak reached a milestone. */
	function milestonesFor(userId: string): { date: LocalDate; days: number }[] {
		const acts = logs.activities.filter((a) => a.user_id === userId);
		if (!acts.length) return [];
		const first = acts.reduce((min, a) => (a.date < min ? a.date : min), acts[0].date);
		const seasonStart = app.season?.start_date ?? today;
		const { days } = computeStreak({
			activities: acts,
			passDays: logs.restDays.filter((r) => r.user_id === userId).map((r) => r.date),
			today,
			startDate: first < seasonStart ? first : seasonStart
		});
		return milestoneHits(days);
	}

	const items = $derived.by(() => {
		const list: Item[] = [];
		// The Feed keeps everything, including posts from before the season. They sit below a line and count for nothing.
		for (const a of logs.allActivities) list.push({ kind: 'activity', key: `a:${a.id}`, at: a.created_at, a });
		for (const c of logs.allCheckIns) {
			if (c.energy === null && c.whole_foods === null) continue;
			const minutes = logs.allActivities.filter((a) => a.user_id === c.user_id && a.date === c.date).reduce((n, a) => n + a.minutes, 0);
			list.push({ kind: 'checkin', key: `c:${c.user_id}:${c.date}`, at: c.updated_at ?? `${c.date}T20:00:00Z`, c, minutes });
		}
		for (const f of social.fitChecks) list.push({ kind: 'fit', key: `f:${f.id}`, at: f.created_at, f });
		for (const m of app.members) {
			for (const hit of milestonesFor(m.user_id)) {
				list.push({ kind: 'milestone', key: `m:${m.user_id}:${hit.days}:${hit.date}`, at: `${hit.date}T23:59:59Z`, who: m.profile.display_name, days: hit.days });
			}
		}
		return list.sort((x, y) => y.at.localeCompare(x.at)).slice(0, 60);
	});

	/** Where the season begins in the list: the first post from before its first day. */
	const from = $derived(app.challengeFrom);
	const dayOf = (item: Item): LocalDate =>
		item.kind === 'activity' ? item.a.date : item.kind === 'checkin' ? item.c.date : localDateOf(new Date(item.at), app.profile?.time_zone);
	const firstOld = $derived(from ? (items.find((item) => item.kind !== 'milestone' && dayOf(item) < from)?.key ?? null) : null);
	const seasonLine = $derived(
		app.season ? `${app.season.name} started · ${new Date(`${app.season.start_date}T12:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })}` : ''
	);

	function dayLabel(d: LocalDate) {
		if (d === today) return 'Today';
		if (d === addDays(today, -1)) return 'Yesterday';
		return new Date(`${d}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
	}
	function timeLabel(iso: string) {
		const d = new Date(iso);
		const zone = app.profile?.time_zone;
		const day = localDateOf(d, zone);
		const time = d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: zone }).replace(' ', '');
		return day === today ? time : `${dayLabel(day)} · ${time}`;
	}
	const MARTHA = { yes: 'Yes', partly: 'Half', no: 'No' } as const;
</script>

<header class="top">
	<h1>The Feed</h1>
	<span class="live" class:on={social.live}><i></i>{social.live ? 'Live' : 'Offline'}</span>
</header>
<Stripes />
<FeedFilter current="all" />

<main>
	{#if !items.length}
		<div class="panel empty">
			<p class="headline">Nothing here <span class="glow">yet.</span></p>
			<p>Log a session and it lands here. Photos encouraged.</p>
			<a class="text-button" href="/log">Log a session</a>
		</div>
	{/if}

	{#each items as item (item.key)}
		{#if item.key === firstOld}
			<div class="season-line" role="separator">
				<span class="label">{seasonLine}</span>
				<span class="before">Before the season. These don't count.</span>
			</div>
		{/if}
		{#if item.kind === 'activity'}
			{@const a = item.a}
			<article class="post">
				<div class="meta">
					<span>{nameOf(a.user_id)} · {TYPE_LABELS[a.type]}{a.source === 'health' ? ' · From watch' : ''}</span>
					<span class="when">{a.date === localDateOf(new Date(a.created_at), app.profile?.time_zone) ? timeLabel(a.created_at) : dayLabel(a.date)}</span>
				</div>
				{#if a.photo_path}<Photo path={a.photo_path} video={a.video_path} alt={`${nameOf(a.user_id)}'s session ${a.video_path ? 'video' : 'photo'}`} />{/if}
				<div class="body">
					<p class="big">{a.minutes} min. {TYPE_LABELS[a.type]}.</p>
					{#if a.note}<p class="note">{a.note}</p>{/if}
				</div>
				<PostActions target={{ kind: 'activity', id: a.id, owner: a.user_id }} />
			</article>
		{:else if item.kind === 'fit'}
			{@const f = item.f}
			<article class="post">
				<div class="meta">
					<span>{nameOf(f.user_id)} · Fit check</span>
					<span class="when">{timeLabel(f.created_at)}</span>
				</div>
				<Photo path={f.photo_path} video={f.video_path} alt={`${nameOf(f.user_id)}'s fit check`} />
				{#if f.caption}<div class="body"><p class="note">{f.caption}</p></div>{:else}<div class="gap"></div>{/if}
				<PostActions target={{ kind: 'fit', id: f.id, owner: f.user_id }} />
			</article>
		{:else if item.kind === 'checkin'}
			{@const c = item.c}
			<article class="post">
				<div class="meta">
					<span>{nameOf(c.user_id)} · Check-in</span>
					<span class="when">{dayLabel(c.date)}</span>
				</div>
				{#if c.photo_path}<Photo path={c.photo_path} alt={`${nameOf(c.user_id)}'s meal photo`} />{/if}
				<div class="scores">
					<div><b>{c.energy ? `${c.energy}/5` : '–'}</b><span>Energy</span></div>
					<div><b>{c.whole_foods ? MARTHA[c.whole_foods] : '–'}</b><span>Martha day</span></div>
					<div><b>{item.minutes}</b><span>Min moved</span></div>
				</div>
				<PostActions target={{ kind: 'checkin', id: `${c.user_id}:${c.date}`, owner: c.user_id }} />
			</article>
		{:else}
			<article class="breaking">
				<span class="tagline">Breaking</span>
				<p class="big">{item.who} hits {NUMBER_WORDS[item.days] ?? item.days} days straight</p>
				<p>{MILESTONE_LINES[item.days] ?? ''}</p>
			</article>
		{/if}
	{/each}
</main>

<style>
	.season-line {
		display: grid;
		justify-items: center;
		gap: 4px;
		padding: 14px 0 6px;
		border-top: 1px solid var(--pink);
		box-shadow: 0 -1px 12px rgba(255, 46, 136, 0.35);
		text-align: center;
	}
	.season-line .label {
		color: var(--pink);
	}
	.season-line .before {
		font-size: 0.8125rem;
		color: var(--muted);
	}
	.top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 20px 20px 12px;
	}
	h1 {
		margin: 0;
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 1.375rem;
		text-transform: uppercase;
	}
	.live {
		display: flex;
		align-items: center;
		gap: 6px;
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.8125rem;
		letter-spacing: 2px;
		text-transform: uppercase;
		color: var(--muted);
	}
	.live i {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: currentColor;
	}
	.live.on {
		color: var(--pink);
	}
	main {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 14px 20px 24px;
	}
	.empty {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.empty p {
		margin: 0;
	}
	.post {
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: var(--radius-panel);
		overflow: hidden;
	}
	.meta {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 10px 14px;
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.8125rem;
		letter-spacing: 1.5px;
		text-transform: uppercase;
	}
	.when {
		color: var(--muted);
		text-align: right;
	}
	.body {
		padding: 12px 14px;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.gap {
		height: 12px;
	}
	p {
		margin: 0;
	}
	.big {
		font-family: var(--font-head);
		font-size: 1.25rem;
		line-height: 1.05;
		text-transform: uppercase;
	}
	.note {
		font-size: 0.9375rem;
		color: #cfc6f0;
		overflow-wrap: anywhere;
	}
	.scores {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
		padding: 12px 14px;
	}
	.scores div {
		background: var(--board);
		border-radius: 10px;
		padding: 8px;
		text-align: center;
		box-shadow: var(--tile-edge);
	}
	.scores b {
		display: block;
		font-family: var(--font-digits);
		font-weight: 800;
		font-size: 1.875rem;
		line-height: 1;
	}
	.scores span {
		font-family: var(--font-label);
		font-weight: 600;
		font-size: 0.75rem;
		letter-spacing: 1px;
		text-transform: uppercase;
		color: var(--muted);
	}
	.breaking {
		background: var(--pink);
		color: var(--bg);
		padding: 12px 14px;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.breaking .big {
		font-size: 1.125rem;
	}
	.breaking p:last-child {
		font-weight: 500;
		font-size: 0.9375rem;
	}
	.tagline {
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.8125rem;
		letter-spacing: 2px;
		text-transform: uppercase;
	}
</style>

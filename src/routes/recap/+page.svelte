<!--
  The weekly recap: everyone's score for the week on flip tiles, who took it,
  streaks, the team goal, the side quest and the photo of the week. Made to
  be screenshotted. On a Sunday it shows the week so far; from Monday it is
  final. The week is won on percentage of your OWN targets; a tie means
  everyone tied wins, and nobody is ever called the loser.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { app, gentleNow } from '#lib/app-state.svelte.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Confetti from '#lib/components/Confetti.svelte';
	import FlipNumber from '#lib/components/FlipNumber.svelte';
	import Photo from '#lib/components/Photo.svelte';
	import Screen from '#lib/components/Screen.svelte';
	import { COACH_NAME, COACH_PHOTO, recapHeadline, recapLine, standingLine } from '#lib/coach.ts';
	import { addDays, daysBetween, isLocalDate, localDateOf, weekStart as mondayOf, type LocalDate } from '#lib/core/dates.ts';
	import { logs } from '#lib/logs.svelte.ts';
	import { groupTargets, questProgressFor } from '#lib/quest-data.svelte.ts';
	import { social } from '#lib/social.svelte.ts';
	import { streakFor, weekSummaryFor } from '#lib/week-data.svelte.ts';
	import { questForWeek } from '../../../supabase/functions/_shared/quests.ts';

	const previewDay = import.meta.env.DEV ? page.url.searchParams.get('day') : null;
	const today = $derived(previewDay ?? localDateOf(new Date(), app.profile?.time_zone));
	const season = $derived(app.season);
	$effect(() => {
		if (app.members.length) void groupTargets.load();
	});

	const firstWeek = $derived(season ? mondayOf(season.start_date) : null);
	const thisWeek = $derived(mondayOf(today));
	// Which week to show: the one asked for, else this week on a Sunday, else the last finished one.
	const week = $derived.by<LocalDate>(() => {
		const asked = page.url.searchParams.get('week');
		if (asked && isLocalDate(asked) && mondayOf(asked) === asked && asked <= thisWeek) return asked;
		const isSunday = daysBetween(thisWeek, today) === 6;
		const last = addDays(thisWeek, -7);
		return isSunday || !firstWeek || last < firstWeek ? thisWeek : last;
	});
	const weekEnd = $derived(addDays(week, 6));
	const final = $derived(today > weekEnd);
	const inSeason = $derived(!!season && !!firstWeek && week >= firstWeek && week <= season.end_date);
	const weekNumber = $derived(firstWeek ? Math.floor(daysBetween(firstWeek, week) / 7) + 1 : 1);
	const hasEarlier = $derived(!!firstWeek && addDays(week, -7) >= firstWeek);
	const hasLater = $derived(addDays(week, 7) <= thisWeek);

	const people = $derived(
		[...app.members]
			.sort((x, y) => Number(y.user_id === app.userId) - Number(x.user_id === app.userId))
			.map((m) => {
				const w = weekSummaryFor(m.user_id, week, today);
				const me = m.user_id === app.userId;
				return {
					id: m.user_id,
					me,
					name: m.profile.display_name,
					shown: me ? 'You' : m.profile.display_name,
					photo: m.profile.photo_path,
					percent: w.summary.percent,
					score: Math.round(w.summary.percent * 100),
					streak: w.streak,
					stats: [
						{ label: 'Active', done: w.summary.activeDays + w.summary.restDays, target: w.targets.activeDays },
						{ label: 'Cardio 30', done: w.summary.cardioSessions, target: w.targets.cardioSessions },
						{ label: 'Weights 30', done: w.summary.weightsSessions, target: w.targets.weightsSessions },
						{ label: 'Martha', done: w.summary.wholeFoodDays, target: w.targets.wholeFoodDays }
					].filter((s) => s.target > 0)
				};
			})
	);
	const gentle = $derived(gentleNow(today));
	const headline = $derived(final ? recapHeadline(people) : `Week ${weekNumber} so far`);
	const top = $derived(Math.max(0, ...people.map((p) => p.score)));
	const line = $derived.by(() => {
		if (final) return recapLine(people, gentle);
		const me = people.find((p) => p.me);
		return (
			standingLine({
				mine: me?.percent ?? 0,
				friends: people.filter((p) => !p.me).map((p) => ({ name: p.name, percent: p.percent })),
				daysLeft: Math.max(0, daysBetween(today, weekEnd)),
				gentle
			}) ?? 'Still open. The final score lands at midnight on Sunday.'
		);
	});

	// ---- Team goal ------------------------------------------------------------
	const team = $derived.by(() => {
		if (!season) return null;
		let total = 0;
		let added = 0;
		for (const m of app.members) {
			// Active days and rest days both count, the same way the week counts them.
			const upTo = today < weekEnd ? today : weekEnd;
			for (const [date, status] of streakFor(m.user_id, upTo).days) {
				if ((status !== 'active' && status !== 'rest') || date < season.start_date || date > season.end_date) continue;
				total++;
				if (date >= week) added++;
			}
		}
		return { total, added, goal: season.team_goal_days * Math.max(1, app.members.length) };
	});

	// ---- Side quest -----------------------------------------------------------
	const quest = $derived.by(() => {
		const day = season && week < season.start_date ? season.start_date : week;
		const q = questForWeek(season, day);
		if (!q) return null;
		return { name: q.quest.name, done: questProgressFor(q.quest.id, q.weekStart)?.done ?? false };
	});

	// ---- Photo of the week: the session photo with the most reactions ----------
	const photo = $derived.by(() => {
		const withPhotos = logs.activities.filter((a) => a.photo_path && a.date >= week && a.date <= weekEnd);
		if (!withPhotos.length) return null;
		const cheers = (id: string) => social.reactions.filter((r) => r.target_kind === 'activity' && r.target_id === id).length;
		const best = [...withPhotos].sort((a, b) => cheers(b.id) - cheers(a.id) || b.created_at.localeCompare(a.created_at))[0];
		return { path: best.photo_path!, by: app.members.find((m) => m.user_id === best.user_id)?.profile.display_name ?? 'Someone' };
	});

	// ---- Confetti, once, for a week you took ------------------------------------
	let party = $state(false);
	$effect(() => {
		const me = people.find((p) => p.me);
		if (!final || gentle || !logs.loaded || !me || me.score === 0 || me.score !== top || people.length < 2) return;
		const key = `rb50:recap:${app.userId}`;
		try {
			if (localStorage.getItem(key) === week) return;
			localStorage.setItem(key, week);
		} catch {
			return;
		}
		party = true;
	});

	const dateLabel = $derived(
		new Date(`${weekEnd}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'short' })
	);
</script>

<Screen title="Recap" back="/">
	{#if !inSeason}
		<div class="panel">
			<p class="headline">No result <span class="glow">yet.</span></p>
			<p>The first recap arrives at the end of the season's first week.</p>
		</div>
	{:else}
		<div class="card">
			<p class="label date">{dateLabel}</p>
			<p class="label final">Week {weekNumber} · {final ? 'Final' : 'So far'}</p>
			<h2>{headline}</h2>

			<div class="scores" class:solo={people.length === 1}>
				{#each people as p (p.id)}
					<div class="person" class:top={final && people.length > 1 && p.score === top && top > 0}>
						<div class="who">
							<Avatar name={p.name} path={p.photo} size={32} />
							<span>{p.shown}</span>
						</div>
						<FlipNumber value={p.score} digits={p.score >= 100 ? 3 : 2} size={p.score >= 100 ? 64 : 84} label="percent of targets" />
						<span class="label">% of targets</span>
						<ul>
							{#each p.stats as s (s.label)}
								<li><span>{s.label}</span><b>{s.done}<i>/{s.target}</i></b></li>
							{/each}
							<li><span>Streak</span><b>{p.streak}</b></li>
						</ul>
					</div>
				{/each}
			</div>

			<div class="chet">
				<a class="chet-link" href="/chet" aria-label="Meet Chet"><img src={COACH_PHOTO} alt="" width="48" height="48" /></a>
				<p><span class="label">{COACH_NAME}</span>{line}</p>
			</div>

			{#if team}
				<div class="row">
					<span class="label">Team goal</span>
					<span>{team.total} of {team.goal} days{team.added ? ` · ${team.added} this week` : ''}</span>
				</div>
			{/if}
			{#if quest?.done}
				<div class="row">
					<span class="label">Side quest</span>
					<span class="won">{quest.name} · Done</span>
				</div>
			{/if}

			{#if photo}
				<div class="pow">
					<span class="label">Photo of the week · {photo.by}</span>
					<Photo path={photo.path} alt={`Photo of the week, from ${photo.by}`} />
				</div>
			{/if}
		</div>

		<div class="nav">
			{#if hasEarlier}<a class="text-button" href={`/recap?week=${addDays(week, -7)}`}>Week {weekNumber - 1}</a>{:else}<span></span>{/if}
			{#if final}<a class="text-button" href="/targets">Set your targets</a>{/if}
			{#if hasLater}<a class="text-button" href={`/recap?week=${addDays(week, 7)}`}>Week {weekNumber + 1}</a>{:else}<span></span>{/if}
		</div>
	{/if}
</Screen>
{#if party}<Confetti big ondone={() => (party = false)} />{/if}

<style>
	.card {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 18px 16px;
		border: 1px solid var(--line);
		border-radius: var(--radius-panel);
		background: var(--panel);
	}
	p {
		margin: 0;
	}
	.date {
		color: var(--muted);
	}
	.final {
		color: var(--pink);
		text-shadow: var(--glow-pink);
		letter-spacing: 3px;
	}
	h2 {
		margin: 0;
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 1.625rem;
		line-height: 1.1;
		text-transform: uppercase;
		color: var(--yellow);
		text-shadow: var(--glow-yellow);
	}
	.scores {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
	}
	.scores.solo {
		grid-template-columns: 1fr;
	}
	.person {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		min-width: 0;
		padding: 12px 8px;
		border: 1px solid var(--line);
		border-radius: 10px;
		background: var(--board);
	}
	.person.top {
		border-color: var(--yellow);
		box-shadow: var(--glow-yellow);
	}
	.who {
		display: flex;
		align-items: center;
		gap: 8px;
		max-width: 100%;
		font-weight: 600;
	}
	.who span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	ul {
		list-style: none;
		margin: 4px 0 0;
		padding: 0;
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	li {
		display: flex;
		justify-content: space-between;
		font-size: 0.875rem;
		color: #cfc6f0;
	}
	li b {
		font-family: var(--font-digits);
		font-weight: 800;
		font-size: 1.125rem;
		color: var(--text);
	}
	li i {
		font-style: normal;
		color: var(--muted);
		font-size: 0.875rem;
	}
	.chet {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.chet img {
		flex: none;
		width: 48px;
		height: 48px;
		border-radius: 50%;
		object-fit: cover;
		box-shadow: 0 0 0 2px var(--pink);
	}
	.chet p {
		display: flex;
		flex-direction: column;
	}
	.chet .label {
		color: var(--yellow);
	}
	.row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		padding-top: 10px;
		border-top: 1px solid var(--line);
	}
	.won {
		color: var(--yellow);
	}
	.pow {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding-top: 10px;
		border-top: 1px solid var(--line);
	}
	.pow :global(.photo) {
		border-radius: 10px;
		overflow: hidden;
	}
	.nav {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
	}
	.nav a:last-child {
		justify-self: end;
	}
</style>

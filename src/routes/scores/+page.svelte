<!--
  Scores: this week side by side, the season so far, your own numbers and
  the badges you are closest to. The week is scored on each person's
  percentage of their OWN targets, so it measures showing up, never who did
  more. Nobody is ranked on minutes, distance or badges, and with roasts off
  or a tough week on there is no talk of winning.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { app, gentleNow } from '#lib/app-state.svelte.ts';
	import { badgesFor } from '#lib/badge-data.svelte.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import BadgeArt from '#lib/components/BadgeArt.svelte';
	import Screen from '#lib/components/Screen.svelte';
	import { COACH_NAME, standingLine } from '#lib/coach.ts';
	import { addDays, canLogFor, dateRange, daysBetween, localDateOf, weekStart, type LocalDate } from '#lib/core/dates.ts';
	import { CARDIO_TYPES, LONG_SESSION_MINUTES, WEIGHTS_TYPE, weeklyResult } from '#lib/core/points.ts';
	import { ACTIVE_DAY_MINUTES, minutesByDay } from '#lib/core/streak.ts';
	import { logs, TYPE_LABELS } from '#lib/logs.svelte.ts';
	import { groupTargets } from '#lib/quest-data.svelte.ts';
	import { streakFor, weekSummaryFor } from '#lib/week-data.svelte.ts';
	import { countText } from '../../../supabase/functions/_shared/badges.ts';

	const previewDay = import.meta.env.DEV ? page.url.searchParams.get('day') : null;
	const today = $derived(previewDay ?? localDateOf(new Date(), app.profile?.time_zone));
	const season = $derived(app.season);
	const gentle = $derived(gentleNow(today));
	$effect(() => {
		if (app.members.length) void groupTargets.load();
	});

	// You first, then everyone else.
	const members = $derived([...app.members].sort((x, y) => Number(y.user_id === app.userId) - Number(x.user_id === app.userId)));
	const shown = (m: (typeof members)[number]) => (m.user_id === app.userId ? 'You' : m.profile.display_name);

	// ---- This week ------------------------------------------------------------
	const thisWeek = $derived(weekStart(today));
	const weeks = $derived(
		members.map((m) => {
			const w = weekSummaryFor(m.user_id, thisWeek, today);
			return {
				id: m.user_id,
				me: m.user_id === app.userId,
				name: shown(m),
				photo: m.profile.photo_path,
				percent: Math.round(w.summary.percent * 100),
				raw: w.summary.percent,
				streak: w.streak,
				rows: [
					{ label: 'Active days', done: w.summary.activeDays + w.summary.restDays, target: w.targets.activeDays },
					{ label: 'Cardio 30', done: w.summary.cardioSessions, target: w.targets.cardioSessions },
						{ label: 'Weights 30', done: w.summary.weightsSessions, target: w.targets.weightsSessions },
					{ label: 'Martha days', done: w.summary.wholeFoodDays, target: w.targets.wholeFoodDays }
				].filter((r) => r.target > 0)
			};
		})
	);
	const standing = $derived.by(() => {
		const me = weeks.find((w) => w.me);
		if (!me) return null;
		return standingLine({ mine: me.raw, friends: weeks.filter((w) => !w.me).map((w) => ({ name: w.name, percent: w.raw })), daysLeft: 6 - daysBetween(thisWeek, today), gentle });
	});
	// On a Sunday: this week's recap. Otherwise last week's result, once there is one.
	const recapLink = $derived.by(() => {
		if (!season || today < season.start_date) return null;
		if (daysBetween(thisWeek, today) === 6) return "This week's recap";
		return addDays(thisWeek, -7) >= weekStart(season.start_date) ? "Last week's result" : null;
	});

	// ---- The season -----------------------------------------------------------
	// The goal is a number of active days EACH (Kim's decision, 13 Dec 2026).
	// The team bar is everyone's days added up, against that number times the group.
	const seasonDays = (userId: string) => {
		if (!season) return 0;
		// An active day or a rest day (one covered by a rest pass), the same
		// way the week counts them. Rest days count: Kim's decision, 13 Dec 2026.
		let n = 0;
		for (const [date, status] of streakFor(userId, today).days)
			if ((status === 'active' || status === 'rest') && date >= season.start_date && date <= season.end_date) n++;
		return n;
	};
	/**
	 * The whole challenge as a grid: one square a day for each person, a row a week.
	 * Shows showing up only (moved, rest, missed, to come), never how much.
	 */
	const grids = $derived.by(() => {
		if (!season || today < season.start_date) return [];
		const first = weekStart(season.start_date);
		const all = dateRange(first, addDays(weekStart(season.end_date), 6));
		return members.map((m) => {
			const days = streakFor(m.user_id, today < season.end_date ? today : season.end_date).days;
			const cells = all.map((date) => {
				const outside = date < season.start_date || date > season.end_date;
				const state = outside ? 'outside' : date > today ? 'ahead' : date === today && days.get(date) === 'pending' ? 'today' : (days.get(date) ?? 'missed');
				return { date, state };
			});
			return { id: m.user_id, name: shown(m), me: m.user_id === app.userId, cells, done: cells.filter((c) => c.state === 'active' || c.state === 'rest').length };
		});
	});
	const dayNumber = $derived(season && today >= season.start_date ? Math.min(daysBetween(season.start_date, today), daysBetween(season.start_date, season.end_date)) + 1 : 0);
	const seasonLength = $derived(season ? daysBetween(season.start_date, season.end_date) + 1 : 0);
	const each = $derived(season?.team_goal_days ?? 0);
	const teamDays = $derived(app.members.reduce((n, m) => n + seasonDays(m.user_id), 0));
	const goal = $derived(each * Math.max(1, app.members.length));
	/** The finished weeks of the season, oldest first. */
	const finishedWeeks = $derived.by(() => {
		if (!season) return [];
		const out: LocalDate[] = [];
		for (let w = weekStart(season.start_date); addDays(w, 6) < today && w <= season.end_date; w = addDays(w, 7)) out.push(w);
		return out;
	});
	// A week goes to whoever has the top percentage of their own targets. A tie
	// goes to everyone tied, and a week where nobody logged goes to nobody.
	const seasonRows = $derived.by(() => {
		const won = new Map<string, number>();
		for (const w of finishedWeeks) {
			const people = members.map((m) => ({ id: m.user_id, summary: weekSummaryFor(m.user_id, w, addDays(w, 6)).summary }));
			const result = weeklyResult(people);
			// An unused rest pass still scores a little, so a week only counts for someone who actually moved in it.
			for (const id of result.winners) if ((people.find((x) => x.id === id)?.summary.activeDays ?? 0) > 0) won.set(id, (won.get(id) ?? 0) + 1);
		}
		return members.map((m) => {
			const s = streakFor(m.user_id, today);
			return { id: m.user_id, me: m.user_id === app.userId, name: shown(m), photo: m.profile.photo_path, won: won.get(m.user_id) ?? 0, days: seasonDays(m.user_id), streak: s.current, best: s.best };
		});
	});
	const showWins = $derived(!gentle && members.length > 1 && finishedWeeks.length > 0);

	// ---- Your numbers ---------------------------------------------------------
	// Once the season is on, these count from its first day (warm-ups from before don't).
	const from = $derived(season && today >= season.start_date ? season.start_date : '');
	const mine = $derived(logs.activities.filter((a) => a.user_id === app.userId && a.date <= today && a.date >= from));
	const numbers = $derived.by(() => {
		const active = [...minutesByDay(mine).values()].filter((m) => m >= ACTIVE_DAY_MINUTES).length;
		const martha = new Set(logs.checkIns.filter((c) => c.user_id === app.userId && c.whole_foods === 'yes' && c.date <= today && c.date >= from).map((c) => c.date)).size;
		return [
			{ label: 'Active days', value: active },
			{ label: 'Cardio 30', value: mine.filter((a) => a.minutes >= LONG_SESSION_MINUTES && CARDIO_TYPES.includes(a.type)).length },
			{ label: 'Weights 30', value: mine.filter((a) => a.minutes >= LONG_SESSION_MINUTES && a.type === WEIGHTS_TYPE).length },
			{ label: 'Martha days', value: martha }
		];
	});
	/** Your weeks, oldest first, ending with this one. */
	const lastWeeks = $derived.by(() => {
		const uid = app.userId;
		if (!uid) return [];
		// Only weeks of the challenge: nothing from before its first week.
		const firstWeek = season && today >= season.start_date ? weekStart(season.start_date) : '';
		return [3, 2, 1, 0].filter((back) => addDays(thisWeek, -7 * back) >= firstWeek).map((back) => {
			const start = addDays(thisWeek, -7 * back);
			const end = addDays(start, 6);
			const s = weekSummaryFor(uid, start, end < today ? end : today).summary;
			const label = back === 0 ? 'This week' : new Date(`${start}T12:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
			return { start, label, percent: Math.round(s.percent * 100), full: s.hitAllTargets, now: back === 0 };
		});
	});
	const recent = $derived(mine.slice(0, 5));
	function dayLabel(d: LocalDate) {
		if (d === today) return 'Today';
		if (d === addDays(today, -1)) return 'Yesterday';
		return new Date(`${d}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
	}

	// ---- Badges: the three you are closest to ----------------------------------
	const badges = $derived(app.userId ? badgesFor(app.userId, today) : null);
	const closest = $derived(
		(badges ?? [])
			.filter((b) => b.next !== null)
			.sort((a, b) => b.progress - a.progress)
			.slice(0, 3)
	);
	const levels = $derived(badges?.reduce((n, b) => n + b.level, 0) ?? 0);
</script>

<Screen title="Scores">
	<section class="panel">
		<div class="row-head">
			<h2 class="label">This week</h2>
			<a class="label link" href="/targets">Your targets</a>
		</div>
		<div class="weeks" class:solo={weeks.length === 1} class:many={weeks.length > 2}>
			{#each weeks as w (w.id)}
				<div class="col" class:me={w.me}>
					<div class="who-row">
						<Avatar name={w.name} path={w.photo} size={32} />
						<span class="who">{w.name}</span>
					</div>
					<p class="score" aria-label={`${w.name}: ${w.percent} percent of this week's targets`}>{w.percent}<span>%</span></p>
					{#each w.rows as r (r.label)}
						<div class="target">
							<span class="label">{r.label}</span>
							<span class="count">{r.done} of {r.target}</span>
							<span class="dots" aria-hidden="true">
								{#each Array(r.target) as _, i (i)}<i class:on={i < r.done}></i>{/each}
							</span>
						</div>
					{/each}
					<p class="label run">Streak {w.streak}</p>
				</div>
			{/each}
		</div>
		{#if standing}
			<p class="standing"><span class="label">{COACH_NAME}</span>{standing}</p>
		{/if}
		{#if recapLink}
			<a class="text-button" href="/recap">{recapLink}</a>
		{/if}
	</section>

	{#if season}
		<section class="panel">
			<div class="row-head">
				<h2 class="label">The season</h2>
				<span class="label">{season.name}</span>
			</div>
			<div class="row-head goal">
				<span class="label">Team goal</span>
				<span class="label">{teamDays} / {goal} days{app.members.length > 1 ? ` · ${each} each` : ''}</span>
			</div>
			<div class="bar" role="progressbar" aria-label="Team goal" aria-valuenow={teamDays} aria-valuemin={0} aria-valuemax={goal}>
				<span style="width: {goal ? Math.min(100, (teamDays / goal) * 100) : 0}%"></span>
			</div>
			{#if grids.length}
				<div class="row-head goal">
					<span class="label">Every day so far</span>
					<span class="label">Day {dayNumber} of {seasonLength}</span>
				</div>
				<div class="grids">
					{#each grids as g (g.id)}
						<figure class:me={g.me}>
							<figcaption class="label">{g.name}</figcaption>
							<div class="grid" role="img" aria-label="{g.name}: {g.done} days done of {dayNumber} so far">
								{#each g.cells as c (c.date)}<i class={c.state}></i>{/each}
							</div>
						</figure>
					{/each}
				</div>
				<p class="key label" aria-hidden="true">
					<span><i class="active"></i>Moved</span><span><i class="rest"></i>Rest</span><span><i class="missed"></i>Missed</span><span><i class="today"></i>Today</span>
				</p>
			{/if}
			<table>
				<thead>
					<tr>
						<th scope="col"><span class="visually-hidden">Who</span></th>
						<th scope="col" class="label">Days</th>
						{#if showWins}<th scope="col" class="label">Weeks won</th>{/if}
						<th scope="col" class="label">Streak</th>
						<th scope="col" class="label">Best</th>
					</tr>
				</thead>
				<tbody>
					{#each seasonRows as r (r.id)}
						<tr class:me={r.me}>
							<th scope="row"><Avatar name={r.name} path={r.photo} size={28} /><span>{r.name}</span></th>
							<td>{r.days}<span class="of">/{each}</span></td>
							{#if showWins}<td>{r.won}</td>{/if}
							<td>{r.streak}</td>
							<td>{r.best}</td>
						</tr>
					{/each}
				</tbody>
			</table>
			{#if showWins}<p class="small">A week goes to the top percentage. A tie goes to both.</p>{/if}
		</section>
	{/if}

	<section class="panel">
		<h2 class="label">Your numbers</h2>
		<ul class="tiles">
			{#each numbers as n (n.label)}
				<li><span class="num">{n.value}</span><span class="label">{n.label}</span></li>
			{/each}
		</ul>
		<h3 class="label sub">Your weeks</h3>
		<ul class="four">
			{#each lastWeeks as w (w.start)}
				<li class:full={w.full} class:now={w.now}>
					<span class="col-bar" aria-hidden="true"><i style="height: {Math.max(4, w.percent)}%"></i></span>
					<span class="num small-num">{w.percent}<span>%</span></span>
					<span class="label">{w.label}</span>
				</li>
			{/each}
		</ul>
		{#if recent.length}
			<h3 class="label sub">Your sessions</h3>
			<ul class="sessions">
				{#each recent as a (a.id)}
					<li>
						<a href={`/log?id=${a.id}`}>
							<span class="what">{TYPE_LABELS[a.type]} · {a.minutes} min</span>
							<span class="when">
								{dayLabel(a.date)}
								{#if logs.pendingKeys.has(`a:${a.id}`)}<span class="waiting">· Waiting to send</span>{/if}
							</span>
							{#if canLogFor(a.date, today)}<span class="edit label">Edit</span>{/if}
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	<section class="panel">
		<div class="row-head">
			<h2 class="label">Badges · {levels} {levels === 1 ? 'level' : 'levels'}</h2>
			<a class="label link" href="/badges">All badges</a>
		</div>
		{#if closest.length}
			<p class="small">The ones you're closest to.</p>
			<ul class="closest">
				{#each closest as b (b.def.id)}
					<li>
						<BadgeArt id={b.def.id} level={b.level} size={52} />
						<div>
							<span class="bname">{b.def.name}</span>
							<span class="bar thin" role="progressbar" aria-label={`${b.def.name}: ${b.count} of ${b.next}`} aria-valuenow={b.count} aria-valuemin={0} aria-valuemax={b.next ?? 0}>
								<span class="l{b.level + 1}" style="width: {b.progress * 100}%"></span>
							</span>
							<span class="small">{b.count} of {countText(b.def, b.next ?? 0)}</span>
						</div>
					</li>
				{/each}
			</ul>
		{:else if badges}
			<p class="small">Every badge at the top level. Outstanding.</p>
		{/if}
		<a class="text-button" href="/quests">Quest log</a>
	</section>

	<section class="how">
		<h2 class="label">How this works</h2>
		<p>Your streak is days in a row with ten minutes or more. A rest day keeps it going.</p>
		<p>The percentage is how far you are through your own weekly targets. Everyone sets their own, so it measures showing up, not who did more.</p>
		<p>The team goal is a number of days each for the season. Active days and rest days both count. The bar adds everyone's together.</p>
	</section>
</Screen>

<style>
	h2,
	h3 {
		margin: 0;
	}
	.panel {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.row-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 10px;
	}
	.row-head h2 {
		color: var(--cyan);
	}
	.link {
		text-decoration: none;
		color: var(--yellow);
	}
	.weeks {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}
	.weeks.solo {
		grid-template-columns: 1fr;
	}
	.weeks.many {
		grid-auto-flow: column;
		grid-auto-columns: 46%;
		grid-template-columns: none;
		overflow-x: auto;
	}
	.col {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 12px;
		border: 1px solid var(--line);
		border-radius: 10px;
		background: var(--tile-bottom);
		min-width: 0;
	}
	.col.me {
		border-color: var(--pink);
	}
	.who-row {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.who {
		min-width: 0;
		font-weight: 600;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.score {
		margin: 0;
		font-family: var(--font-digits);
		font-weight: 800;
		font-size: 3.25rem;
		line-height: 1;
	}
	.col.me .score {
		color: var(--yellow);
		text-shadow: var(--glow-yellow);
	}
	.score span {
		font-size: 1.25rem;
		color: var(--muted);
		text-shadow: none;
	}
	.target {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 2px 6px;
		align-items: baseline;
	}
	.count {
		font-family: var(--font-digits);
		font-weight: 700;
	}
	.dots {
		grid-column: 1 / -1;
		display: flex;
		gap: 4px;
	}
	.dots i {
		flex: 1;
		max-width: 22px;
		height: 6px;
		border-radius: 3px;
		background: var(--line);
	}
	.dots i.on {
		background: var(--cyan);
		box-shadow: var(--glow-cyan);
	}
	.run {
		margin: 2px 0 0;
		color: var(--pink);
	}
	.standing {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.standing .label {
		color: var(--cyan);
	}
	.goal {
		margin-bottom: -6px;
	}
	.grids {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
		gap: 16px;
	}
	.grids figure {
		margin: 0;
		display: grid;
		gap: 6px;
	}
	.grids figure.me figcaption {
		color: var(--yellow);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 3px;
	}
	.grid i,
	.key i {
		display: block;
		aspect-ratio: 1;
		border-radius: 3px;
		border: 1px solid var(--line);
		background: transparent;
	}
	.grid i.outside {
		visibility: hidden;
	}
	.grid i.ahead {
		opacity: 0.45;
	}
	i.active {
		background: var(--cyan);
		border-color: var(--cyan);
	}
	i.rest {
		background: transparent;
		border-color: var(--cyan);
	}
	i.missed {
		background: var(--board);
	}
	i.today {
		border-color: var(--pink);
		box-shadow: var(--glow-pink);
	}
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		margin: 0;
		font-size: 0.6875rem;
	}
	.key span {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.key i {
		width: 10px;
	}
	.bar {
		display: block;
		height: 10px;
		border-radius: 5px;
		background: var(--board);
		border: 1px solid var(--line);
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		background: var(--cyan);
	}
	.bar.thin {
		height: 8px;
	}
	.bar .l2 {
		background: var(--pink);
	}
	.bar .l3 {
		background: var(--yellow);
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	thead th {
		padding: 0 0 4px;
		text-align: right;
		font-weight: 600;
	}
	tbody th {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 6px 0;
		text-align: left;
		font-weight: 600;
	}
	td {
		width: 19%;
		text-align: right;
		font-family: var(--font-digits);
		font-weight: 800;
		font-size: 1.5rem;
	}
	td .of {
		font-size: 0.8125rem;
		font-weight: 600;
		color: var(--muted);
	}
	tr.me td {
		color: var(--yellow);
	}
	.small {
		margin: 0;
		font-size: 0.8125rem;
		color: var(--muted);
	}
	.tiles {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 8px;
	}
	.tiles li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: 10px 2px;
		border-radius: 8px;
		background: linear-gradient(var(--tile-top), var(--tile-bottom));
		border: 1px solid var(--line);
		text-align: center;
	}
	.tiles .label {
		font-size: 0.6875rem;
		letter-spacing: 0.5px;
	}
	.num {
		font-family: var(--font-digits);
		font-weight: 800;
		font-size: 2rem;
		line-height: 1;
	}
	.sub {
		margin-top: 6px;
	}
	.four {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 8px;
	}
	.four li {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		text-align: center;
	}
	.four .label {
		font-size: 0.6875rem;
		letter-spacing: 0.5px;
	}
	.col-bar {
		width: 100%;
		height: 56px;
		display: flex;
		align-items: flex-end;
		border-bottom: 1px solid var(--line);
	}
	.col-bar i {
		display: block;
		width: 60%;
		margin: 0 auto;
		border-radius: 4px 4px 0 0;
		background: var(--line);
	}
	.now .col-bar i {
		background: var(--cyan);
	}
	.full .col-bar i {
		background: var(--yellow);
		box-shadow: var(--glow-yellow);
	}
	.small-num {
		font-size: 1.25rem;
	}
	.small-num span {
		font-size: 0.75rem;
		color: var(--muted);
	}
	.sessions {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.sessions a {
		display: flex;
		align-items: baseline;
		gap: 10px;
		min-height: var(--tap);
		padding: 6px 0;
		border-top: 1px solid var(--line);
		color: inherit;
		text-decoration: none;
	}
	.what {
		font-weight: 600;
	}
	.when {
		flex: 1;
		color: var(--muted);
		font-size: 0.875rem;
	}
	.waiting {
		color: var(--orange);
	}
	.edit {
		color: var(--cyan);
	}
	.closest {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 12px;
	}
	.closest li {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.closest div {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.bname {
		font-family: var(--font-head);
		font-size: 0.9375rem;
		text-transform: uppercase;
	}
	.how {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 0 4px;
	}
	.how p {
		margin: 0;
		font-size: 0.875rem;
		color: var(--muted);
	}
</style>

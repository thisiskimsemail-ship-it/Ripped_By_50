<!--
  Home is today: your streak, today's board for everyone, the week in one
  line each, the side quest and the big Log button. The detail is on Scores. Everything is worked out
  on the phone from the logs, using the tested rules in core/.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { app, gentleNow, toughWeekOn } from '#lib/app-state.svelte.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Banner from '#lib/components/Banner.svelte';
	import FlipNumber from '#lib/components/FlipNumber.svelte';
	import Stripes from '#lib/components/Stripes.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import { addDays, daysBetween, localDateOf, weekStart } from '#lib/core/dates.ts';
	import { ACTIVE_DAY_MINUTES, milestoneHits, milestoneReached } from '#lib/core/streak.ts';
	import Celebration from '#lib/components/Celebration.svelte';
	import Confetti from '#lib/components/Confetti.svelte';
	import QuestCard from '#lib/components/QuestCard.svelte';
	import Tinsel from '#lib/components/Tinsel.svelte';
	import { aiCoach } from '#lib/ai-coach.svelte.ts';
	import { askChetAboutNewSessions } from '#lib/chet-comments.svelte.ts';
	import { badgeUnlocks } from '#lib/badge-unlocks.svelte.ts';
	import { chetNotes } from '#lib/chet-notes.svelte.ts';
	import BadgeUnlock from '#lib/components/BadgeUnlock.svelte';
	import SeasonOpening from '#lib/components/SeasonOpening.svelte';
	import { OCCASION_LOGGED } from '#lib/coach.ts';
	import { occasionOn } from '../../supabase/functions/_shared/rules.ts';
	import { streakFor as sharedStreakFor, weekSummaryFor } from '#lib/week-data.svelte.ts';
	import { groupTargets, questProgressFor } from '#lib/quest-data.svelte.ts';
	import { questForWeek } from '../../supabase/functions/_shared/quests.ts';
	import { announce } from '#lib/push.svelte.ts';
	import { social } from '#lib/social.svelte.ts';
	import { logs } from '#lib/logs.svelte.ts';
	import CoachCard from '#lib/components/CoachCard.svelte';
	import MorningCard from '#lib/components/MorningCard.svelte';
	import type { DayStatus } from '#lib/coach.ts';
	import { checkInLine, loggedLine, REST_LINES } from '#lib/messages.ts';
	import { supabase } from '#lib/supabase.ts';
	import { DEFAULT_TARGETS, targetsFor, toTargets, type TargetRow } from '#lib/targets.ts';
	import { onMount } from 'svelte';

	// While developing: /?day=2026-12-16 shows Home as it would look on that day.
	const previewDay = import.meta.env.DEV ? page.url.searchParams.get('day') : null;
	const today = $derived(previewDay ?? localDateOf(new Date(), app.profile?.time_zone));
	const season = $derived(app.season);
	const seasonLabel = $derived.by(() => {
		if (!season) return '';
		const d = daysBetween(season.start_date, today);
		if (d < 0) return `${season.name} · starts in ${-d} ${d === -1 ? 'day' : 'days'}`;
		if (today > season.end_date) return `${season.name} · finished`;
		return `${season.name} · Wk ${Math.floor(d / 7) + 1}`;
	});

	// ---- Streak -------------------------------------------------------------
	const streakFor = (userId: string) => sharedStreakFor(userId, today);
	const mine = $derived(app.userId ? streakFor(app.userId) : null);

	// ---- Today's board ------------------------------------------------------
	const board = $derived(
		app.members.map((m) => {
			const mins = logs.activities.filter((a) => a.user_id === m.user_id && a.date === today).reduce((n, a) => n + a.minutes, 0);
			const rest = logs.restDays.some((r) => r.user_id === m.user_id && r.date === today);
			const checkedIn = logs.checkIns.some((c) => c.user_id === m.user_id && c.date === today);
			const status = mins >= ACTIVE_DAY_MINUTES ? 'done' : rest ? 'rest' : mins > 0 ? 'started' : 'waiting';
			const tag = status === 'done' ? `${mins} min` : status === 'rest' ? 'Rest day' : status === 'started' ? `${mins} min so far` : 'Not yet';
			return { ...m, status, tag, checkedIn, me: m.user_id === app.userId };
		})
	);

	// ---- This week, side by side ------------------------------------------------
	// Everyone's week against their OWN targets. The percentage is the score.
	$effect(() => {
		if (app.members.length) void groupTargets.load();
	});
	const weekFor = (userId: string) => weekSummaryFor(userId, weekStart(today), today);
	const weeks = $derived(
		// You first, then everyone else.
		[...app.members]
			.sort((x, y) => Number(y.user_id === app.userId) - Number(x.user_id === app.userId))
			.map((m) => {
				const w = weekFor(m.user_id);
				const me = m.user_id === app.userId;
				return {
					id: m.user_id,
					me,
					name: me ? 'You' : m.profile.display_name,
					photo: m.profile.photo_path,
					percent: Math.round(w.summary.percent * 100),
					streak: w.streak,
					rows: [
						{ label: 'Active days', done: w.summary.activeDays + w.summary.restDays, target: w.targets.activeDays },
						{ label: 'Cardio 30', done: w.summary.cardioSessions, target: w.targets.cardioSessions },
						{ label: 'Weights 30', done: w.summary.weightsSessions, target: w.targets.weightsSessions },
						{ label: 'Martha days', done: w.summary.wholeFoodDays, target: w.targets.wholeFoodDays }
					].filter((r) => r.target > 0),
					raw: w.summary.percent
				};
			})
	);
	// ---- Me -------------------------------------------------------------------
	const myToday = $derived(board.find((b) => b.me));
	const dogName = $derived((app.profile?.dog_name ?? '').split(',')[0].trim() || null);
	const myRecent = $derived(logs.activities.filter((a) => a.user_id === app.userId).slice(0, 5));
	const restToday = $derived(myToday?.status === 'rest');
	const canRest = $derived(myToday?.status === 'waiting' && (mine?.passesLeftThisWeek ?? 0) > 0);

	// ---- Morning check-in: energy first, then Chet's plan for the day ----------
	const myEnergy = $derived(logs.checkIns.find((c) => c.user_id === app.userId && c.date === today)?.energy ?? null);
	const morningFacts = $derived.by(() => {
		const me = weeks.find((w) => w.me);
		const row = (label: string): [number, number] => {
			const r = me?.rows.find((x) => x.label === label);
			return r ? [r.done, r.target] : [0, 0];
		};
		return {
			daysLeft: 7 - daysBetween(weekStart(today), today),
			active: row('Active days'),
			cardio: row('Cardio 30'),
			weights: row('Weights 30'),
			martha: row('Martha days'),
			movedToday: myToday?.status === 'done',
			gentle: gentleNow(today),
			date: today
		};
	});
	// The plan stays up until today's session is in; then Chet's usual line is back.
	const showMorning = $derived(!!myToday && !occasionOn(today) && (myEnergy === null || myToday.status !== 'done'));
	const beforeMidday = new Date().getHours() < 12;
	function pickEnergy(n: number) {
		void logs.saveCheckIn({ date: today, energy: n });
	}

	let toast = $state('');

	// ---- Celebrations (DESIGN.md §7) ------------------------------------------
	// This phone remembers the streak it last showed, so it can tell when the
	// number has gone up: the tile flips, and a milestone gets its own screen.
	let shownStreak = $state<number | null>(null);
	let burst = $state(false);
	let milestone = $state<number | null>(null);
	let celebrated = false;
	const justLogged = page.url.searchParams.get('logged') !== null;

	const remember = {
		get(key: string): string | null {
			try {
				return localStorage.getItem(`rb50:${key}:${app.userId}`);
			} catch {
				return null;
			}
		},
		set(key: string, value: string) {
			try {
				localStorage.setItem(`rb50:${key}:${app.userId}`, value);
			} catch {
				// Private browsing: nothing to remember with. Fine.
			}
		}
	};

	$effect(() => {
		// Wait until the logs are in, then run once.
		if (celebrated || !mine || !app.userId || !(logs.loaded || justLogged)) return;
		celebrated = true;
		const now = mine.current;
		const stored = remember.get('streak');
		const before = stored === null ? now : Number(stored);
		const comeback = now === 1 && mine.best > 1;

		if (justLogged) {
			const latest = myRecent[0];
			toast = occasion ? OCCASION_LOGGED[occasion] : loggedLine({ minutes: latest?.minutes ?? 30, streak: now, comeback, dog: latest?.type === 'walk' ? dogName : null });
			void goto('/', { replace: true, shallow: true });
		}

		// While developing: /?celebrate=7 shows the milestone screen without needing the streak.
		const preview = import.meta.env.DEV ? Number(page.url.searchParams.get('celebrate')) || null : null;
		const hit = preview ?? milestoneReached(before, now);
		const seenKey = `${hit}:${today}`;
		if (hit && (preview || remember.get('milestone') !== seenKey)) {
			if (!preview) remember.set('milestone', seenKey);
			milestone = hit;
		} else if (justLogged && !comeback && !toughWeekOn(today)) {
			// A comeback gets Chet's gentle line and no confetti.
			burst = true;
			bigBurst = !!occasion;
		}
		if (now > before) {
			// Show the old number for a beat, then flip to the new one.
			shownStreak = before;
			setTimeout(() => (shownStreak = null), 350);
		}
		remember.set('streak', String(now));
	});

	function tellFriends() {
		if (milestone) announce({ kind: 'milestone', days: milestone });
	}

	// A friend's milestone from today or yesterday: a small card with a clap button.
	let cheered = $state<string[]>([]);
	onMount(() => {
		try {
			cheered = JSON.parse(remember.get('cheered') ?? '[]');
		} catch {
			cheered = [];
		}
	});
	const friendMilestones = $derived.by(() => {
		const out: { key: string; userId: string; name: string; days: number; activityId: string | null }[] = [];
		for (const m of app.members) {
			if (m.user_id === app.userId) continue;
			for (const hit of milestoneHits(streakFor(m.user_id).days)) {
				if (hit.date < addDays(today, -1)) continue;
				const key = `${m.user_id}:${hit.days}:${hit.date}`;
				if (cheered.includes(key)) continue;
				const act = logs.activities.find((a) => a.user_id === m.user_id && a.date === hit.date);
				out.push({ key, userId: m.user_id, name: m.profile.display_name, days: hit.days, activityId: act?.id ?? null });
			}
		}
		return out;
	});
	function dismissCheer(key: string) {
		cheered = [...cheered, key].slice(-20);
		remember.set('cheered', JSON.stringify(cheered));
	}
	async function clap(f: (typeof friendMilestones)[number]) {
		dismissCheer(f.key);
		if (!f.activityId) return;
		const already = social.reactions.some((r) => r.target_kind === 'activity' && r.target_id === f.activityId && r.user_id === app.userId && r.kind === 'clap');
		if (!already) await social.toggleReaction({ kind: 'activity', id: f.activityId, owner: f.userId }, 'clap');
		toast = `Clap sent to ${f.name}.`;
	}

	// ---- Special days: Christmas tinsel, New Year fireworks --------------------------
	const occasion = $derived(occasionOn(today));
	let bigBurst = $state(false);

	// ---- AI Coach Chet ---------------------------------------------------------------
	// Only for someone who switched it on, and never on gentle or special days.
	const aiOn = $derived(!!app.profile?.ai_coach && !gentleNow(today) && !occasion && !previewDay);
	$effect(() => {
		const me = weeks.find((w) => w.me);
		if (!aiOn || !myToday || !mine || !me || !logs.loaded || !social.loaded || !groupTargets.rows.length) return;
		const row = (label: string): [number, number] => {
			const r = me.rows.find((x) => x.label === label);
			return r ? [r.done, r.target] : [0, 0];
		};
		const todays = logs.activities.filter((a) => a.user_id === app.userId && a.date === today);
		const part = questProgress?.parts.find((p) => p.who === app.userId || p.who === 'team');
		void aiCoach.load(today, {
			status: myToday.status as DayStatus,
			streak: mine.current,
			best: mine.best,
			daysLeft: 6 - daysBetween(weekStart(today), today),
			active: row('Active days'),
			cardio: row('Cardio 30'),
			weights: row('Weights 30'),
			martha: row('Martha days'),
			percent: me.percent,
			todayMinutes: todays.reduce((n, a) => n + a.minutes, 0),
			todayTypes: [...new Set(todays.map((a) => a.type))],
			quest: part ? [part.have, part.need] : null,
			questDone: questProgress?.done ?? false,
			friends: weeks
				.filter((w) => !w.me)
				.map((w) => ({ id: w.id, percent: w.percent, streak: w.streak, movedToday: board.find((b) => b.user_id === w.id)?.status === 'done' }))
		});
	});

	// A new session might deserve a comment from Chet in the Feed. The server decides.
	$effect(() => {
		if (previewDay || !logs.loaded || !social.loaded || !groupTargets.rows.length || !logs.activities.length) return;
		void askChetAboutNewSessions(today);
	});

	// A badge level this phone hasn't seen yet gets its own moment.
	$effect(() => {
		if (previewDay || !logs.loaded || !social.loaded || !groupTargets.rows.length) return;
		// Read what the count depends on, so a new log or reaction is checked too.
		void logs.activities.length, logs.checkIns.length, social.reactions.length, social.comments.length;
		badgeUnlocks.check(today);
	});
	// While developing: /?badge=long-haul:2 shows the unlock screen.
	const badgePreview = import.meta.env.DEV ? (page.url.searchParams.get('badge')?.split(':') ?? null) : null;
	let badgePreviewOpen = $state(true);

	// ---- The season opens ---------------------------------------------------------
	// Three full-screen scenes from Chet, once per person, the first time they
	// open the app in the season's first week. /?season=open previews it (dev).
	let opening = $state(false);
	const openingKey = $derived(app.userId && app.season ? `rb50:season-opened:${app.userId}:${app.season.start_date}` : null);
	$effect(() => {
		const s = app.season;
		if (!s || !openingKey || previewDay) return;
		if (import.meta.env.DEV && page.url.searchParams.get('season') === 'open') {
			opening = true;
			return;
		}
		if (today < s.start_date || today > addDays(s.start_date, 6)) return;
		try {
			if (localStorage.getItem(openingKey)) return;
			localStorage.setItem(openingKey, '1');
		} catch {
			return; // Can't remember it was shown, so don't risk showing it every time.
		}
		opening = true;
	});

	// ---- Just logged a Martha day: a word about it -------------------------------
	onMount(() => {
		const m = page.url.searchParams.get('martha');
		if (m === 'yes' || m === 'partly') toast = checkInLine(null, m);
		else if (m === 'no') toast = 'Logged. Tomorrow is a fresh page.';
	});

	// ---- From Chet: the bell ----------------------------------------------------
	onMount(() => {
		void chetNotes.load();
		const again = () => document.visibilityState === 'visible' && void chetNotes.load();
		document.addEventListener('visibilitychange', again);
		return () => document.removeEventListener('visibilitychange', again);
	});

	// ---- Side quest ---------------------------------------------------------------
	const quest = $derived(questForWeek(season, today));
	const questProgress = $derived(quest ? questProgressFor(quest.quest.id, quest.weekStart) : null);
	$effect(() => {
		// The first time this phone sees the quest finished: confetti, and tell the others.
		if (!quest || !questProgress?.done || !logs.loaded || !social.loaded || !app.userId) return;
		const key = `${quest.quest.id}:${quest.weekStart}`;
		if (remember.get('quest') === key) return;
		remember.set('quest', key);
		if (!milestone && !toughWeekOn(today)) burst = true;
		toast = quest.quest.done;
		announce({ kind: 'quest' });
	});

	async function toggleRest() {
		const on = !restToday;
		await logs.setRestDay(today, on);
		toast = on ? REST_LINES[Math.floor(Math.random() * REST_LINES.length)] : 'Rest day undone. Today is open again.';
	}

	const others = $derived(app.members.filter((m) => m.user_id !== app.userId));

</script>

<header class="top">
	<Wordmark />
	<span class="top-right">
		<a class="label season" href="/group">{seasonLabel}</a>
		<a class="bell" href="/from-chet" aria-label={chetNotes.unread ? `From Chet, ${chetNotes.unread} new` : 'From Chet'}>
			<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2.5h-15zM10 21a2 2 0 0 0 4 0" /></svg>
			{#if chetNotes.unread}<span class="dot"></span>{/if}
		</a>
	</span>
</header>
<Stripes />

<main>
	{#if toast}
		<button type="button" class="toast" onclick={() => (toast = '')} aria-live="polite">{toast}</button>
	{/if}

	{#each logs.failed as msg, i (i)}
		<p class="error" role="alert">{msg}</p>
	{/each}
	{#if logs.failed.length}
		<button type="button" class="text-button" onclick={() => logs.dismissFailures()}>Got it</button>
	{/if}

	{#each friendMilestones as f (f.key)}
		<section class="cheer" aria-label={`${f.name} hit a milestone`}>
			<p class="label">Breaking</p>
			<p class="big">{f.name} hit {f.days} days straight</p>
			<div class="cheer-actions">
				<button type="button" class="text-button" onclick={() => clap(f)}>Send a clap</button>
				<button type="button" class="text-button quiet" onclick={() => dismissCheer(f.key)}>Not now</button>
			</div>
		</section>
	{/each}

	{#if occasion === 'christmas'}<Tinsel />{/if}

	<Banner path={app.group?.banner_path ?? null} />

	{#if showMorning}
		<MorningCard energy={myEnergy} facts={morningFacts} morning={beforeMidday} onpick={pickEnergy} />
	{:else if myToday}
		<CoachCard status={myToday.status as DayStatus} gentle={gentleNow(today)} date={today} ai={aiOn ? aiCoach.line : null} />
	{/if}

	<section class="streak">
		<span class="label">Your streak</span>
		<FlipNumber value={shownStreak ?? mine?.current ?? 0} size={96} label="days straight" />
		<span class="label">Days straight{mine && mine.best > mine.current ? ` · Best ${mine.best}` : ''}</span>
	</section>

	<section class="panel">
		<h2 class="label">Today's board</h2>
		<ul class="board">
			{#each board as b (b.user_id)}
				<li>
					<Avatar name={b.profile.display_name} path={b.profile.photo_path} size={36} />
					<span class="who">{b.me ? 'You' : b.profile.display_name}</span>
					{#if b.checkedIn}<span class="tick" title="Checked in" aria-label="Checked in">✓</span>{/if}
					<span class="tag {b.status}">{b.tag}</span>
				</li>
			{/each}
		</ul>
		<div class="today-actions">
			<a class="text-button" href="/log?martha">Log a Martha day</a>
			<a class="text-button" href="/routines">Routines</a>
			<a class="text-button" href="/kitchen">Chet's Kitchen</a>
			{#if restToday}
				<button type="button" class="text-button" onclick={toggleRest}>Undo rest day</button>
			{:else if canRest}
				<button type="button" class="text-button" onclick={toggleRest}>Take a rest day</button>
			{/if}
		</div>
		{#if !others.length}
			<a class="text-button" href="/group">Invite a friend</a>
		{/if}
	</section>

	{#if weeks.length}
		<section class="panel">
			<div class="row-head">
				<h2 class="label">This week</h2>
				<a class="label link" href="/scores">All scores</a>
			</div>
			<ul class="week-lines">
				{#each weeks as w (w.id)}
					<li class:me={w.me}>
						<Avatar name={w.name} path={w.photo} size={28} />
						<span class="who">{w.name}</span>
						<span class="label run">Streak {w.streak}</span>
						<span class="pct" aria-label={`${w.percent} percent of this week's targets`}>{w.percent}<span>%</span></span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if quest && questProgress}
		<QuestCard
			quest={quest.quest}
			week={quest.week}
			progress={questProgress}
			solo={app.members.length < 2}
			nameOf={(id) => (id === app.userId ? 'You' : (app.members.find((m) => m.user_id === id)?.profile.display_name ?? 'Someone'))}
		/>
	{/if}

	<div class="cta">
		<a class="log-button" href="/log">Log a session</a>
	</div>
</main>

{#if opening && app.season}
	<SeasonOpening
		name={app.season.name}
		days={app.season.team_goal_days}
		firstDay={today === app.season.start_date}
		people={app.members.map((m) => ({ name: m.user_id === app.userId ? 'You' : m.profile.display_name, photo: m.profile.photo_path }))}
		quiet={toughWeekOn(today)}
		onclose={() => (opening = false)}
	/>
{/if}
{#if burst}<Confetti big={bigBurst} ondone={() => (burst = false)} />{/if}
{#if !opening && !milestone && badgeUnlocks.queue.length}
	{#key badgeUnlocks.queue[0].id}
		<BadgeUnlock
			id={badgeUnlocks.queue[0].id}
			level={badgeUnlocks.queue[0].level}
			gentle={gentleNow(today)}
			quiet={toughWeekOn(today)}
			more={badgeUnlocks.queue.length - 1}
			onclose={() => badgeUnlocks.done()}
		/>
	{/key}
{:else if badgePreview && badgePreviewOpen}
	<BadgeUnlock id={badgePreview[0] as never} level={Number(badgePreview[1]) || 1} gentle={gentleNow(today)} onclose={() => (badgePreviewOpen = false)} />
{/if}
{#if milestone}
	<Celebration
		days={milestone}
		gentle={gentleNow(today)}
		friends={others.map((m) => m.profile.display_name)}
		quiet={toughWeekOn(today)}
		ontell={tellFriends}
		onclose={() => (milestone = null)}
	/>
{/if}

<style>
	.top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		padding: 20px 20px 12px;
	}
	.season {
		text-decoration: none;
		text-align: right;
	}
	.top-right {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.bell {
		position: relative;
		flex: none;
		display: grid;
		place-items: center;
		width: var(--tap);
		height: var(--tap);
		margin-right: -10px;
		color: var(--cyan);
	}
	.bell .dot {
		position: absolute;
		top: 9px;
		right: 9px;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--pink);
		box-shadow: var(--glow-pink);
	}
	main {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 20px;
		padding: 20px 20px 24px;
	}
	.toast {
		border: 1px solid var(--yellow);
		background: var(--panel);
		color: var(--yellow);
		border-radius: var(--radius-panel);
		padding: 14px 16px;
		font: inherit;
		font-weight: 600;
		text-align: left;
		box-shadow: var(--glow-yellow);
		cursor: pointer;
	}
	.cheer {
		padding: 14px 16px;
		border-radius: var(--radius-panel);
		background: var(--pink);
		color: var(--bg);
		box-shadow: var(--glow-pink);
	}
	.cheer p {
		margin: 0;
	}
	.cheer .label {
		color: var(--bg);
	}
	.cheer .big {
		font-family: var(--font-head);
		font-size: 1.125rem;
		line-height: 1.2;
		text-transform: uppercase;
	}
	.cheer-actions {
		display: flex;
		gap: 16px;
		margin-top: 6px;
	}
	.cheer .text-button {
		color: var(--bg);
	}
	.cheer .quiet {
		opacity: 0.7;
	}
	.streak {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
	}
	.panel h2 {
		margin: 0;
	}
	ul {
		list-style: none;
		margin: 12px 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.board li {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.who {
		flex: 1;
		font-weight: 600;
	}
	.tick {
		color: var(--cyan);
		font-weight: 700;
	}
	.tag {
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.75rem;
		letter-spacing: 1.5px;
		text-transform: uppercase;
		color: var(--muted);
		border: 1px solid var(--line);
		border-radius: var(--radius-tag);
		padding: 2px 8px;
	}
	.tag.done {
		color: var(--bg);
		background: var(--cyan);
		border-color: var(--cyan);
	}
	.tag.rest {
		color: var(--yellow);
		border-color: var(--yellow);
	}
	.tag.started {
		color: var(--orange);
		border-color: var(--orange);
	}
	.today-actions {
		display: flex;
		justify-content: space-between;
		margin-top: 12px;
	}
	.row-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}
	.link {
		text-decoration: none;
		color: var(--yellow);
	}
	.week-lines {
		list-style: none;
		margin: 10px 0 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.week-lines li {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.week-lines .who {
		flex: 1;
		min-width: 0;
		font-weight: 600;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.week-lines .run {
		margin: 0;
	}
	.week-lines .pct {
		min-width: 3.2em;
		text-align: right;
		font-family: var(--font-display, var(--font-head));
		font-size: 1.5rem;
		line-height: 1;
	}
	.week-lines .pct span {
		font-size: 0.75rem;
		color: var(--muted);
	}
	.week-lines li.me .pct {
		color: var(--yellow);
	}
	.run {
		margin: 2px 0 0;
		color: var(--muted);
	}
	.cta {
		margin-top: auto;
		position: sticky;
		bottom: calc(76px + var(--safe-bottom));
	}
	.log-button {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 60px;
		border-radius: 999px;
		background: var(--pink);
		color: var(--bg);
		box-shadow: var(--button-glow);
		font-family: var(--font-head);
		font-size: 1.125rem;
		text-transform: uppercase;
		text-decoration: none;
	}
</style>

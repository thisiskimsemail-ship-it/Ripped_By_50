<!-- Set your weekly targets. Your first set apply now; changes start next Monday. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { app } from '#lib/app-state.svelte.ts';
	import NeonButton from '#lib/components/NeonButton.svelte';
	import Screen from '#lib/components/Screen.svelte';
	import Stepper from '#lib/components/Stepper.svelte';
	import { localDateOf } from '#lib/core/dates.ts';
	import { LONG_SESSION_MINUTES } from '#lib/core/points.ts';
	import { supabase } from '#lib/supabase.ts';
	import { DEFAULT_TARGETS, effectiveWeekForChange, targetsFor, type TargetRow } from '#lib/targets.ts';

	const first = page.url.searchParams.get('first') === '1';
	const today = localDateOf(new Date(), app.profile?.time_zone);

	let rows = $state<TargetRow[]>([]);
	let loaded = $state(false);
	let active = $state(DEFAULT_TARGETS.activeDays);
	let cardio = $state(DEFAULT_TARGETS.cardioSessions);
	let weights = $state(DEFAULT_TARGETS.weightsSessions);
	let food = $state(DEFAULT_TARGETS.wholeFoodDays);
	let busy = $state(false);
	let saved = $state('');
	let error = $state('');

	$effect(() => {
		if (!app.userId) return;
		void supabase
			.from('weekly_targets')
			.select('week_start, active_days, cardio_sessions, weights_sessions, whole_food_days')
			.eq('user_id', app.userId)
			.then(({ data }) => {
				rows = data ?? [];
				// Show the latest saved targets (including any already set for next week).
				const latest = [...rows].sort((a, b) => b.week_start.localeCompare(a.week_start))[0];
				if (latest) {
					active = latest.active_days;
					cardio = latest.cardio_sessions;
					weights = latest.weights_sessions;
					food = latest.whole_food_days;
				}
				loaded = true;
			});
	});

	const startsFrom = $derived(effectiveWeekForChange(rows, today));
	const current = $derived(targetsFor(rows, today));

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!app.userId) return;
		busy = true;
		error = '';
		const { error: err } = await supabase.from('weekly_targets').upsert({
			user_id: app.userId,
			week_start: startsFrom,
			active_days: active,
			cardio_sessions: cardio,
			weights_sessions: weights,
			whole_food_days: food,
			updated_at: new Date().toISOString()
		});
		busy = false;
		if (err) {
			error = "Didn't save. Check your connection and try again.";
			return;
		}
		if (first) {
			await goto('/', { replace: true });
			return;
		}
		saved = current ? 'Saved. These start on Monday.' : 'Saved. These count from this week.';
		rows = [...rows.filter((r) => r.week_start !== startsFrom), { week_start: startsFrom, active_days: active, cardio_sessions: cardio, weights_sessions: weights, whole_food_days: food }];
	}
</script>

<Screen title="Weekly targets" back={first ? undefined : '/'}>
	<h2 class="headline">Your week, <span class="glow">your rules.</span></h2>
	<p class="muted">
		You only compete against these. Hit more of your own targets than your friends hit of theirs and the week is yours.
	</p>

	{#if loaded}
		<form onsubmit={save}>
			<div class="target panel">
				<div>
					<h3 class="label">Active days</h3>
					<p>10 minutes or more counts.</p>
				</div>
				<Stepper bind:value={active} min={0} max={7} label="active days" />
			</div>
			<div class="target panel">
				<div>
					<h3 class="label">{LONG_SESSION_MINUTES} min cardio</h3>
					<p>A walk, run, swim, ride or row of {LONG_SESSION_MINUTES} minutes or more.</p>
				</div>
				<Stepper bind:value={cardio} min={0} max={14} label="cardio sessions" />
			</div>
			<div class="target panel">
				<div>
					<h3 class="label">{LONG_SESSION_MINUTES} min weights</h3>
					<p>A weights session of {LONG_SESSION_MINUTES} minutes or more.</p>
				</div>
				<Stepper bind:value={weights} min={0} max={14} label="weights sessions" />
			</div>
			<div class="target panel">
				<div>
					<h3 class="label">Martha days</h3>
					<p>Days of mostly real food, made from scratch where you can. No counting.</p>
				</div>
				<Stepper bind:value={food} min={0} max={7} label="Martha days" />
			</div>

			<p class="muted small">
				{current ? 'Changes start next Monday. This week stays as it was.' : 'These count from this week.'}
			</p>
			{#if error}<p class="error" role="alert">{error}</p>{/if}
			{#if saved}<p class="ok" role="status">{saved}</p>{/if}
			<NeonButton type="submit" disabled={busy}>{busy ? 'Saving…' : 'Lock them in'}</NeonButton>
		</form>
	{/if}
</Screen>

<style>
	p {
		margin: 0;
	}
	.muted {
		color: var(--muted);
	}
	.small {
		font-size: 0.875rem;
	}
	.ok {
		color: var(--cyan);
		font-weight: 600;
	}
	form {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.target {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.target h3 {
		margin: 0 0 2px;
		color: var(--text);
	}
	.target p {
		color: var(--muted);
		font-size: 0.875rem;
	}
</style>

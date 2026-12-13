<!-- Start a group (with its first season), or jump to joining one with a code. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { app } from '#lib/app-state.svelte.ts';
	import NeonButton from '#lib/components/NeonButton.svelte';
	import Screen from '#lib/components/Screen.svelte';
	import { addDays, localDateOf, weekdayIndex } from '#lib/core/dates.ts';
	import { applyPresetBanner } from '#lib/presets.ts';
	import { supabase } from '#lib/supabase.ts';

	const today = localDateOf(new Date(), app.profile?.time_zone);
	// Seasons start on a Monday: today if it is one, otherwise next Monday.
	const nextMonday = weekdayIndex(today) === 0 ? today : addDays(today, 7 - weekdayIndex(today));

	let groupName = $state('');
	let seasonName = $state('Season 1');
	let start = $state(nextMonday);
	let end = $state(addDays(nextMonday, 13 * 7 - 1)); // 13 weeks, ends on a Sunday
	let goal = $state(90);
	let code = $state('');
	let busy = $state(false);
	let error = $state('');

	async function create(e: SubmitEvent) {
		e.preventDefault();
		if (end <= start) {
			error = 'The season needs to finish after it starts.';
			return;
		}
		busy = true;
		error = '';
		const { data: group, error: gErr } = await supabase.rpc('create_group', { group_name: groupName.trim() }).single<{ id: string }>();
		if (gErr || !group) {
			busy = false;
			error = "Couldn't make the group. Check your connection and try again.";
			return;
		}
		await applyPresetBanner(group.id);
		const { error: sErr } = await supabase.from('seasons').insert({
			group_id: group.id,
			name: seasonName.trim() || 'Season 1',
			start_date: start,
			end_date: end,
			team_goal_days: goal
		});
		await app.load();
		busy = false;
		if (sErr) {
			error = 'The group is made, but the season didn\'t save. You can add it from the group screen.';
			return;
		}
		await goto('/group?new=1', { replace: true });
	}

	function join(e: SubmitEvent) {
		e.preventDefault();
		void goto(`/join?code=${encodeURIComponent(code.trim().toUpperCase())}`);
	}
</script>

<Screen title="Your crew">
	<section class="panel">
		<h2 class="label">Got an invite code?</h2>
		<form class="row" onsubmit={join}>
			<input class="input code" bind:value={code} maxlength="8" autocapitalize="characters" autocomplete="off" placeholder="ABCD2345" aria-label="Invite code" />
			<button class="text-button" type="submit" disabled={code.trim().length < 8}>Join</button>
		</form>
	</section>

	<h2 class="headline">Or start <span class="glow">a group.</span></h2>

	<form class="stack" onsubmit={create}>
		<label class="field">
			<span class="label">Group name</span>
			<input class="input" required maxlength="40" bind:value={groupName} placeholder="Kim and Kate" />
		</label>
		<label class="field">
			<span class="label">Season name</span>
			<input class="input" required maxlength="40" bind:value={seasonName} />
		</label>
		<div class="two">
			<label class="field">
				<span class="label">Starts</span>
				<input class="input" type="date" required bind:value={start} />
			</label>
			<label class="field">
				<span class="label">Finishes</span>
				<input class="input" type="date" required bind:value={end} />
			</label>
		</div>
		<label class="field">
			<span class="label">Team goal: days each (active or rest)</span>
			<input class="input" type="number" inputmode="numeric" min="1" max="9999" required bind:value={goal} />
		</label>
		{#if error}<p class="error" role="alert">{error}</p>{/if}
		<NeonButton type="submit" disabled={busy || !groupName.trim()}>{busy ? 'Setting up…' : 'Start the season'}</NeonButton>
	</form>
</Screen>

<style>
	.panel h2 {
		margin: 0 0 10px;
	}
	.row {
		display: flex;
		gap: 10px;
		align-items: center;
	}
	.code {
		font-family: var(--font-label);
		font-weight: 700;
		letter-spacing: 3px;
		text-transform: uppercase;
	}
	.stack {
		display: flex;
		flex-direction: column;
		gap: 18px;
	}
	.two {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
</style>

<!--
  Notifications on the Me screen: turn them on for this phone, mute, and
  quiet hours, the coach's evening reminders and roast level. Each setting
  saves as soon as it changes.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { app } from '#lib/app-state.svelte.ts';
	import { addDays, localDateOf } from '#lib/core/dates.ts';
	import { push, sendTest } from '#lib/push.svelte.ts';
	import { supabase } from '#lib/supabase.ts';

	let muted = $state(app.profile?.muted ?? false);
	let quietStart = $state((app.profile?.quiet_start ?? '21:00').slice(0, 5));
	let quietEnd = $state((app.profile?.quiet_end ?? '07:00').slice(0, 5));
	let nudgesOn = $state(app.profile?.nudges_on ?? true);
	let nudgeFirst = $state((app.profile?.nudge_first ?? '18:00').slice(0, 5));
	let nudgeSecond = $state((app.profile?.nudge_second ?? '20:00').slice(0, 5));
	let roast = $state(app.profile?.roast_level ?? 'mild');
	let level = $state(app.profile?.notify_level ?? 'all');
	let weeklyEmail = $state(app.profile?.weekly_email ?? true);
	let emailNote = $state('');
	async function testEmail() {
		emailNote = 'Sending…';
		const { data, error } = await supabase.functions.invoke('weekly-email', { body: {} });
		const result = (data as { result?: string } | null)?.result;
		if (!error && result === 'sent') emailNote = 'Sent. Check your inbox (and the spam folder, just this once).';
		else if (result === 'too-soon') emailNote = 'One test every ten minutes. Try again shortly.';
		else if (result === 'not-set-up') emailNote = "Email isn't set up yet.";
		else emailNote = "The test didn't send. Check your connection and try again.";
	}
	const LEVELS = { all: 'Everything', important: 'Messages and milestones', reminders: 'Reminders only' } as const;
	const ROASTS = { off: 'Off', mild: 'Mild', spicy: 'Spicy' } as const;
	// Tough week: on for seven days, then it switches itself off.
	const today = localDateOf(new Date(), app.profile?.time_zone);
	let toughUntil = $state(app.profile?.tough_week_until ?? null);
	const tough = $derived(!!toughUntil && toughUntil >= today);
	const toughLabel = $derived(
		tough && toughUntil ? new Date(`${toughUntil}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'short' }) : ''
	);
	async function setTough(on: boolean) {
		toughUntil = on ? addDays(today, 6) : null;
		await save({ tough_week_until: toughUntil });
	}
	let note = $state('');
	let saveError = $state('');

	onMount(() => void push.refresh());

	async function save(change: Partial<Pick<NonNullable<typeof app.profile>, 'muted' | 'quiet_start' | 'quiet_end' | 'nudges_on' | 'nudge_first' | 'nudge_second' | 'roast_level' | 'tough_week_until' | 'notify_level' | 'weekly_email'>>) {
		if (!app.userId) return;
		saveError = '';
		const { error } = await supabase.from('profiles').update(change).eq('id', app.userId);
		if (error) saveError = "That didn't save. Check your connection and try again.";
		else if (app.profile) Object.assign(app.profile, change);
	}

	async function turnOn() {
		note = await push.enable();
		if (push.status === 'on') note = "Notifications are on. You'll hear when your group moves.";
	}
	async function test() {
		note = 'Sending…';
		const sent = await sendTest();
		note = sent === null ? "The test didn't send. Check your connection and try again." : sent > 0 ? 'Test sent. It should pop up in a moment.' : "Nothing to send to. Turn notifications off and on again.";
	}
	async function turnOff() {
		await push.disable();
		note = 'Notifications are off on this phone.';
	}
</script>

<details class="panel">
	<summary>
		<span class="label">Notifications</span>
		<span class="state">{muted ? 'Muted' : push.status === 'on' ? LEVELS[level] : 'Off on this phone'}</span>
	</summary>
	<div class="body">

	{#if push.status === 'on'}
		<p>On for this phone. You'll hear when a friend logs, reacts or replies.</p>
		<div class="row">
			<button type="button" class="text-button" onclick={test}>Send a test</button>
			<button type="button" class="text-button" onclick={turnOff} disabled={push.busy}>Turn off on this phone</button>
		</div>
	{:else if push.status === 'off'}
		<p>Hear when a friend logs, reacts or replies.</p>
		<button type="button" class="on-button" onclick={turnOn} disabled={push.busy}>Turn on notifications</button>
	{:else if push.status === 'needs-home-screen'}
		<p>On an iPhone, notifications need the app on your home screen first:</p>
		<ol>
			<li>In Safari, tap the Share button.</li>
			<li>Tap <strong>Add to Home Screen</strong>.</li>
			<li>Open Ripped by 50 from your home screen and come back here.</li>
		</ol>
	{:else if push.status === 'blocked'}
		<p>Notifications are blocked for this app in your phone's settings. Allow them there, then come back here.</p>
	{:else if push.status === 'unsupported'}
		<p>This browser can't do notifications. On an iPhone, open the app from your home screen.</p>
	{:else if push.status === 'not-configured'}
		<p>Notifications aren't set up for the app yet. Mute and quiet hours below are saved for when they are.</p>
	{/if}
	{#if note}<p class="note" aria-live="polite">{note}</p>{/if}

	<label class="field">
		<span class="label">What you hear about</span>
		<select class="input" bind:value={level} onchange={() => save({ notify_level: level })}>
			<option value="all">Everything</option>
			<option value="important">Messages and milestones</option>
			<option value="reminders">Coach Chet's reminders only</option>
		</select>
	</label>
	<p class="hint">
		{#if level === 'all'}
			Friends logging, reactions, comments, chat and milestones, plus Coach Chet's reminders.
		{:else if level === 'important'}
			Comments, chat, milestones and finished quests. No alert each time a friend logs or reacts.
		{:else}
			Only Coach Chet's own messages to you: evening reminders, the week's quest and the Sunday recap.
		{/if}
	</p>

	<label class="switch">
		<input
			type="checkbox"
			bind:checked={muted}
			onchange={() => save({ muted })}
		/>
		<span>Mute everything</span>
	</label>

	<div class="quiet" class:dim={muted}>
		<span class="label">Quiet hours</span>
		<div class="times">
			<label>
				<span class="visually-hidden">Quiet from</span>
				<input class="input" type="time" bind:value={quietStart} onchange={() => quietStart && save({ quiet_start: quietStart })} />
			</label>
			<span>to</span>
			<label>
				<span class="visually-hidden">Quiet until</span>
				<input class="input" type="time" bind:value={quietEnd} onchange={() => quietEnd && save({ quiet_end: quietEnd })} />
			</label>
		</div>
		<p class="hint">Nothing arrives in quiet hours, and nothing is saved up for later.</p>
	</div>

	<label class="switch">
		<input type="checkbox" bind:checked={nudgesOn} onchange={() => save({ nudges_on: nudgesOn })} />
		<span>Evening reminders from Coach Chet</span>
	</label>
	<div class="quiet" class:dim={muted || !nudgesOn}>
		<div class="times">
			<label>
				<span class="visually-hidden">First reminder</span>
				<input class="input" type="time" bind:value={nudgeFirst} onchange={() => nudgeFirst && save({ nudge_first: nudgeFirst })} />
			</label>
			<span>then</span>
			<label>
				<span class="visually-hidden">Second reminder</span>
				<input class="input" type="time" bind:value={nudgeSecond} onchange={() => nudgeSecond && save({ nudge_second: nudgeSecond })} />
			</label>
		</div>
		<p class="hint">Only if you haven't done ten minutes and aren't resting.</p>
	</div>

	<label class="switch">
		<input type="checkbox" bind:checked={weeklyEmail} onchange={() => save({ weekly_email: weeklyEmail })} />
		<span>Coach Chet's Sunday letter, by email</span>
	</label>
	<div class="quiet" class:dim={!weeklyEmail}>
		<p class="hint">Chet's thoughts on the week, two highlight photos, everyone's numbers and the week ahead. The same letter goes to the whole group, Sunday at 7pm, to the address you sign in with.</p>
		<div class="row"><button type="button" class="text-button" onclick={testEmail}>Email me a test</button></div>
		{#if emailNote}<p class="hint" role="status">{emailNote}</p>{/if}
	</div>

	{#if saveError}<p class="error" role="alert">{saveError}</p>{/if}
	</div>
</details>

<details class="panel">
	<summary>
		<span class="label">Coach Chet's tone</span>
		<span class="state">{tough ? 'Tough week' : ROASTS[roast as keyof typeof ROASTS]}</span>
	</summary>
	<div class="body">
	<label class="field">
		<span class="label">Roast level</span>
		<select class="input" bind:value={roast} onchange={() => save({ roast_level: roast })}>
			<option value="off">Off: gentle encouragement only</option>
			<option value="mild">Mild: full hype</option>
			<option value="spicy">Spicy: hype with a push</option>
		</select>
	</label>

	<label class="switch">
		<input type="checkbox" checked={tough} onchange={(e) => setTough(e.currentTarget.checked)} />
		<span>Tough week</span>
	</label>
	<p class="hint">
		{#if tough}
			On until {toughLabel}. Coach Chet goes easy: gentle words, no confetti, softer reminders. Nobody else is told.
		{:else}
			Having a rough one? Switch this on and Coach Chet goes easy for seven days. Nobody else is told.
		{/if}
	</p>
	{#if saveError}<p class="error" role="alert">{saveError}</p>{/if}
	</div>
</details>

<style>
	.body {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin-top: 12px;
	}
	summary {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		min-height: var(--tap);
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.state {
		color: var(--cyan);
		font-weight: 600;
		font-size: 0.875rem;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	p,
	ol {
		margin: 0;
	}
	ol {
		padding-left: 20px;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.on-button {
		min-height: 48px;
		border: 0;
		border-radius: 999px;
		background: var(--cyan);
		color: var(--bg);
		font-family: var(--font-head);
		font-size: 0.9375rem;
		text-transform: uppercase;
		box-shadow: var(--glow-cyan);
		cursor: pointer;
	}
	.on-button:disabled {
		opacity: 0.5;
	}
	.text-button {
		align-self: flex-start;
	}
	.row {
		display: flex;
		justify-content: space-between;
		gap: 12px;
	}
	.note {
		color: var(--yellow);
		font-weight: 600;
	}
	.switch {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: var(--tap);
		font-weight: 600;
		cursor: pointer;
	}
	.switch input {
		width: 22px;
		height: 22px;
		accent-color: var(--pink);
	}
	.quiet {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.quiet.dim {
		opacity: 0.5;
	}
	.times {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.times .input {
		width: auto;
	}
	.hint {
		font-size: 0.875rem;
		color: var(--muted);
	}
</style>

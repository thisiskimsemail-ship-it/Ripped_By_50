<!--
  Notifications on the Me screen: turn them on for this phone, mute, and
  quiet hours. Mute and quiet hours save as soon as they change.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { app } from '#lib/app-state.svelte.ts';
	import { push, sendTest } from '#lib/push.svelte.ts';
	import { supabase } from '#lib/supabase.ts';

	let muted = $state(app.profile?.muted ?? false);
	let quietStart = $state((app.profile?.quiet_start ?? '21:00').slice(0, 5));
	let quietEnd = $state((app.profile?.quiet_end ?? '07:00').slice(0, 5));
	let note = $state('');
	let saveError = $state('');

	onMount(() => void push.refresh());

	async function save(change: { muted?: boolean; quiet_start?: string; quiet_end?: string }) {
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

<section class="panel">
	<h2 class="label">Notifications</h2>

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
	{#if saveError}<p class="error" role="alert">{saveError}</p>{/if}
</section>

<style>
	section {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	h2,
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

<!--
  Apple Health setup. A website can't read Apple Health, so the person's
  iPhone sends workouts here with an Apple Shortcut and a private key.
  The key is shown once, when it's made. Only workouts are sent.
-->
<script lang="ts">
	import { PUBLIC_SUPABASE_URL } from '$app/env/public';
	import { app } from '#lib/app-state.svelte.ts';
	import NeonButton from '#lib/components/NeonButton.svelte';
	import Screen from '#lib/components/Screen.svelte';
	import { supabase } from '#lib/supabase.ts';

	const address = `${PUBLIC_SUPABASE_URL}/functions/v1/health`;

	let link = $state<{ created_at: string; last_used_at: string | null } | null>(null);
	let loaded = $state(false);
	let key = $state('');
	let busy = $state(false);
	let error = $state('');
	let copied = $state('');
	let confirmNew = $state(false);

	async function load() {
		const { data } = await supabase.from('health_links').select('created_at, last_used_at').maybeSingle();
		link = data;
		loaded = true;
	}
	$effect(() => {
		if (app.userId) void load();
	});

	async function makeKey() {
		busy = true;
		error = '';
		confirmNew = false;
		const { data, error: err } = await supabase.rpc('create_health_link');
		busy = false;
		if (err || typeof data !== 'string') {
			error = "That didn't work. Check your connection and try again.";
			return;
		}
		key = data;
		await load();
	}

	async function turnOff() {
		if (!app.userId) return;
		busy = true;
		error = '';
		const { error: err } = await supabase.from('health_links').delete().eq('user_id', app.userId);
		busy = false;
		if (err) {
			error = "That didn't work. Check your connection and try again.";
			return;
		}
		key = '';
		link = null;
	}

	async function copy(what: 'address' | 'key') {
		try {
			await navigator.clipboard.writeText(what === 'address' ? address : key);
			copied = what;
			setTimeout(() => (copied = ''), 2000);
		} catch {
			error = "Couldn't copy. Press and hold the text to copy it instead.";
		}
	}

	const when = (iso: string) =>
		new Date(iso).toLocaleString('en-AU', {
			timeZone: app.profile?.time_zone ?? undefined,
			day: 'numeric',
			month: 'short',
			hour: 'numeric',
			minute: '2-digit'
		});
</script>

<Screen title="Apple Health" back="/welcome">
	<p class="lead">Let your watch do the logging. Each night your iPhone sends that day's workouts here, and they count like any other session.</p>

	<section class="panel">
		<h2 class="label">Your private key</h2>
		{#if !loaded}
			<p>Checking…</p>
		{:else if key}
			<p><strong>Copy this now.</strong> It's shown once. If you lose it, make a new one.</p>
			<code class="secret">{key}</code>
			<button type="button" class="text-button" onclick={() => copy('key')}>{copied === 'key' ? 'Copied' : 'Copy key'}</button>
		{:else if link}
			<p>
				Key made {when(link.created_at)}.
				{link.last_used_at ? `Last workout check-in: ${when(link.last_used_at)}.` : 'Nothing has arrived yet.'}
			</p>
			{#if confirmNew}
				<p class="warn">A new key stops the old one straight away. You'll need to paste the new one into your Shortcut.</p>
				<div class="row">
					<button type="button" class="text-button" onclick={makeKey} disabled={busy}>Yes, make a new key</button>
					<button type="button" class="text-button" onclick={() => (confirmNew = false)}>Keep this one</button>
				</div>
			{:else}
				<div class="row">
					<button type="button" class="text-button" onclick={() => (confirmNew = true)}>Make a new key</button>
					<button type="button" class="text-button" onclick={turnOff} disabled={busy}>Turn off</button>
				</div>
			{/if}
		{:else}
			<p>The key is how the app knows the workouts are yours. Only you can see it, and you can replace it any time.</p>
			<NeonButton onclick={makeKey} disabled={busy}>{busy ? 'Making…' : 'Make my key'}</NeonButton>
		{/if}
		{#if error}<p class="error" role="alert">{error}</p>{/if}
	</section>

	<section class="panel">
		<h2 class="label">Set up the Shortcut (once, on your iPhone)</h2>
		<ol>
			<li>Open the <strong>Shortcuts</strong> app. Tap <strong>+</strong> and name it "Ripped by 50".</li>
			<li>Add the action <strong>Find Workouts</strong>. Add a filter: <strong>Start Date is today</strong>.</li>
			<li>Add <strong>Repeat with Each</strong>. It picks up the workouts by itself.</li>
			<li>
				Inside the repeat, add <strong>Get Contents of URL</strong> and paste this address:
				<code>{address}</code>
				<button type="button" class="text-button" onclick={() => copy('address')}>{copied === 'address' ? 'Copied' : 'Copy address'}</button>
			</li>
			<li>
				Tap the arrow on that action. Set <strong>Method</strong> to <strong>POST</strong> and <strong>Request Body</strong> to <strong>JSON</strong>. Add these text fields:
				<dl>
					<div><dt>key</dt><dd>your private key</dd></div>
					<div><dt>type</dt><dd>Repeat Item, then Workout Type</dd></div>
					<div><dt>start</dt><dd>Repeat Item, then Start Date</dd></div>
					<div><dt>duration</dt><dd>Repeat Item, then Duration</dd></div>
					<div><dt>distance</dt><dd>Repeat Item, then Distance (optional)</dd></div>
				</dl>
			</li>
			<li>Tap play to run it once. Say yes when it asks to read Health.</li>
			<li>In the <strong>Automation</strong> tab, tap <strong>+</strong>, choose <strong>Time of Day</strong>, 9:00 pm, Daily, <strong>Run Immediately</strong>, then pick your shortcut.</li>
		</ol>
	</section>

	<section class="panel">
		<h2 class="label">Good to know</h2>
		<ul>
			<li>Only workouts are sent: the type, when it started, how long and how far. Nothing else from Health.</li>
			<li>No double counting. A workout sent twice is saved once, and one you already logged by hand is skipped.</li>
			<li>It covers today and the two days before, same as logging by hand.</li>
			<li>Wrong type or a workout you'd rather not count? Open it from Home and change or delete it.</li>
		</ul>
	</section>
</Screen>

<style>
	.lead,
	p,
	h2,
	ol,
	ul,
	dl {
		margin: 0;
	}
	.lead {
		font-size: 1.0625rem;
	}
	section {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	ol,
	ul {
		padding-left: 20px;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	code {
		display: block;
		margin: 6px 0;
		padding: 10px 12px;
		border-radius: 10px;
		background: var(--bg);
		border: 1px solid var(--line, rgba(255, 255, 255, 0.14));
		font-size: 0.8125rem;
		overflow-wrap: anywhere;
		user-select: all;
	}
	.secret {
		color: var(--yellow);
	}
	dl {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin-top: 8px;
	}
	dl div {
		display: flex;
		gap: 10px;
	}
	dt {
		min-width: 5.5em;
		font-weight: 700;
		color: var(--cyan);
	}
	dd {
		margin: 0;
	}
	.row {
		display: flex;
		justify-content: space-between;
		gap: 12px;
	}
	.warn {
		color: var(--yellow);
		font-weight: 600;
	}
</style>

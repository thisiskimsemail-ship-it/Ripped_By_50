<!--
  Log a session. One screen, built to take under 10 seconds: pick a type
  (your recent ones first), set minutes, file it. Note, photo and day are
  optional. Open with ?id=… to edit or delete one of your own sessions.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { app } from '#lib/app-state.svelte.ts';
	import FlipNumber from '#lib/components/FlipNumber.svelte';
	import NeonButton from '#lib/components/NeonButton.svelte';
	import Stripes from '#lib/components/Stripes.svelte';
	import { addDays, localDateOf, type LocalDate } from '#lib/core/dates.ts';
	import { ACTIVE_DAY_MINUTES } from '#lib/core/streak.ts';
	import { ACTIVITY_TYPES, logs, TYPE_LABELS, type ActivityType } from '#lib/logs.svelte.ts';
	import { photoUrl } from '#lib/app-state.svelte.ts';
	import MarthaLog from '#lib/components/MarthaLog.svelte';
	import { readPicked } from '#lib/video.ts';

	const today = localDateOf(new Date(), app.profile?.time_zone);
	const editing = logs.activities.find((a) => a.id === page.url.searchParams.get('id') && a.user_id === app.userId);

	const days: { date: LocalDate; label: string }[] = [0, 1, 2].map((n) => {
		const date = addDays(today, -n);
		const label =
			n === 0 ? 'Today' : n === 1 ? 'Yesterday' : new Date(`${date}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'short' });
		return { date, label };
	});
	const askedDay = page.url.searchParams.get('date');
	const startDay = editing?.date ?? days.find((d) => d.date === askedDay)?.date ?? today;
	// An old session (outside the window) can be looked at but not changed.
	const locked = !!editing && !days.some((d) => d.date === editing.date);

	// Your recent types first, then the rest in the usual order.
	const types = $derived.by(() => {
		const mine = logs.activities.filter((a) => a.user_id === app.userId).map((a) => a.type);
		const recent = [...new Set(mine)].filter((t): t is (typeof ACTIVITY_TYPES)[number] => ACTIVITY_TYPES.includes(t as never));
		return [...recent, ...ACTIVITY_TYPES.filter((t) => !recent.includes(t))];
	});
	const firstType = editing?.type ?? (logs.activities.find((a) => a.user_id === app.userId)?.type || 'walk');

	// Two things to log: a session, or (in the evening, once you know) a Martha day.
	let mode = $state<'session' | 'martha'>(!editing && page.url.searchParams.has('martha') ? 'martha' : 'session');

	// From one of Chet's routines: "Done it? Log it" fills in the type and minutes.
	const askedType = page.url.searchParams.get('type');
	const askedMinutes = Number(page.url.searchParams.get('minutes'));
	let type = $state<ActivityType>(editing?.type ?? (ACTIVITY_TYPES.find((t) => t === askedType) || firstType));
	let minutes = $state(editing?.minutes ?? (askedMinutes >= 1 && askedMinutes <= 300 ? askedMinutes : 30));
	let date = $state<LocalDate>(startDay);
	let note = $state(editing?.note ?? '');
	let photo = $state<File | null>(null);
	let video = $state<{ file: File; still: Blob } | null>(null);
	let mediaNote = $state('');
	let preview = $state<string | null>(null);
	let removePhoto = $state(false);
	let busy = $state(false);
	let confirmDelete = $state(false);

	const friend = $derived(app.members.find((m) => m.user_id !== app.userId)?.profile.display_name);
	const minNote = $derived(
		minutes >= ACTIVE_DAY_MINUTES ? 'Streak safe. Ten minutes always counts.' : `${ACTIVE_DAY_MINUTES - minutes} more and it counts for the streak.`
	);

	$effect(() => {
		if (editing?.photo_path && !photo && !removePhoto) {
			void photoUrl('log-photos', editing.photo_path).then((u) => {
				if (u && !photo) preview = u;
			});
		}
	});

	function step(by: number) {
		minutes = Math.min(240, Math.max(5, Math.round((minutes + by) / 5) * 5));
	}

	async function pickPhoto(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		mediaNote = '';
		const got = await readPicked(file);
		if (got.kind === 'problem') {
			mediaNote = got.line;
			return;
		}
		photo = got.kind === 'photo' ? got.file : null;
		video = got.kind === 'video' ? { file: got.file, still: got.still } : null;
		removePhoto = false;
		preview = URL.createObjectURL(got.kind === 'video' ? got.still : got.file);
	}

	function clearPhoto() {
		video = null;
		photo = null;
		preview = null;
		removePhoto = true;
	}

	async function fileIt(e: SubmitEvent) {
		e.preventDefault();
		if (busy || locked) return;
		busy = true;
		await logs.saveActivity({ id: editing?.id, date, type, minutes, note, photo, video, removePhoto });
		if (editing) return void (await goto('/', { replace: true }));
		await goto('/?logged=1', { replace: true });
	}

	async function remove() {
		if (!editing || locked) return;
		busy = true;
		await logs.deleteActivity(editing.id);
		await goto('/', { replace: true });
	}
</script>

<header class="bar">
	<a class="close" href="/" aria-label="Close">
		<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"
			><path d="M5 5l14 14M19 5L5 19" /></svg
		>
	</a>
	<h1>{editing ? 'Edit session' : mode === 'martha' ? 'Log a Martha day' : 'Log a session'}</h1>
	<span class="spacer"></span>
</header>
<Stripes />

{#if !editing}
	<div class="modes" role="tablist" aria-label="What to log">
		<button type="button" role="tab" aria-selected={mode === 'session'} class:on={mode === 'session'} onclick={() => (mode = 'session')}>Session</button>
		<button type="button" role="tab" aria-selected={mode === 'martha'} class:on={mode === 'martha'} onclick={() => (mode = 'martha')}>Martha day</button>
	</div>
{/if}

{#if mode === 'martha'}
	<MarthaLog {days} startDay={days.find((d) => d.date === askedDay)?.date ?? today} />
{:else}
<form onsubmit={fileIt}>
	<fieldset disabled={locked}>
		<section>
			<legend class="label">What was it</legend>
			<div class="types">
				{#each types as t (t)}
					<button type="button" class="type" class:on={type === t} aria-pressed={type === t} onclick={() => (type = t)}>
						{TYPE_LABELS[t]}
					</button>
				{/each}
			</div>
		</section>

		<section>
			<span class="label">How long</span>
			<div class="mins">
				<button type="button" class="less" onclick={() => step(-5)} disabled={minutes <= 5} aria-label="Five minutes less">–</button>
				<div class="readout">
					<FlipNumber value={minutes} digits={minutes > 99 ? 3 : 2} size={72} label="minutes" />
					<span class="unit">Min</span>
				</div>
				<button type="button" class="more" onclick={() => step(5)} disabled={minutes >= 240} aria-label="Five minutes more">+</button>
			</div>
			<p class="note-line">{minNote}</p>
		</section>

		<section class="row">
			<label class="photo-btn" class:has={!!preview}>
				{#if preview}
					<img src={preview} alt="" />
					<span>{video || (!photo && editing?.video_path && !removePhoto) ? 'Change video' : 'Change photo'}</span>
				{:else}
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"
						><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg
					>
					<span>Photo or video</span>
				{/if}
				<input type="file" accept="image/*,video/*" onchange={pickPhoto} class="visually-hidden" />
			</label>
			<label class="day">
				<span class="visually-hidden">Which day</span>
				<select bind:value={date}>
					{#each days as d (d.date)}
						<option value={d.date}>{d.label}</option>
					{/each}
					{#if locked && editing}
						<option value={editing.date}>{editing.date}</option>
					{/if}
				</select>
			</label>
		</section>
		{#if mediaNote}<p class="note-line media-note" role="alert">{mediaNote}</p>{/if}
		{#if preview}
			<button type="button" class="text-button remove-photo" onclick={clearPhoto}>{video || (!photo && editing?.video_path) ? 'Remove video' : 'Remove photo'}</button>
		{/if}

		<section class="field">
			<label class="label" for="note">{friend ? `Note for ${friend} (optional)` : 'Note (optional)'}</label>
			<input id="note" class="input" bind:value={note} maxlength="280" placeholder="Hills nearly got me." autocomplete="off" />
		</section>
	</fieldset>

	<div class="cta">
		{#if locked}
			<p class="note-line center">This one's locked in. Sessions can only change for three days.</p>
		{:else}
			<p class="hint">Apple Watch workouts will arrive on their own</p>
			<NeonButton type="submit" disabled={busy}>{editing ? 'Save it' : 'Log it'}</NeonButton>
			{#if editing}
				{#if confirmDelete}
					<div class="confirm">
						<span>Delete this session?</span>
						<button type="button" class="text-button danger" onclick={remove} disabled={busy}>Delete</button>
						<button type="button" class="text-button" onclick={() => (confirmDelete = false)}>Keep</button>
					</div>
				{:else}
					<button type="button" class="text-button" onclick={() => (confirmDelete = true)}>Delete session</button>
				{/if}
			{/if}
		{/if}
	</div>
</form>
{/if}

<style>
	.modes {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 4px;
		margin: 16px 20px 0;
		padding: 4px;
		border: 1px solid var(--line);
		border-radius: var(--radius-panel);
		background: var(--panel);
	}
	.modes button {
		height: 40px;
		border: 0;
		border-radius: calc(var(--radius-panel) - 2px);
		background: transparent;
		color: var(--muted);
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.9375rem;
		letter-spacing: 1px;
		text-transform: uppercase;
		cursor: pointer;
	}
	.modes button.on {
		background: var(--cyan);
		color: var(--bg);
	}
	.bar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 16px 20px 12px;
	}
	.close {
		width: var(--tap);
		height: var(--tap);
		display: flex;
		align-items: center;
		justify-content: center;
		margin-left: -12px;
		color: var(--text);
	}
	.spacer {
		width: var(--tap);
	}
	h1 {
		margin: 0;
		font-family: var(--font-head);
		font-weight: 400;
		font-size: 1.0625rem;
		text-transform: uppercase;
	}
	form {
		flex: 1;
		display: flex;
		flex-direction: column;
		padding: 20px 20px 24px;
	}
	fieldset {
		border: 0;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 22px;
	}
	section {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	legend {
		padding: 0;
		margin-bottom: 10px;
	}
	.types {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
	}
	.type {
		height: 52px;
		border-radius: var(--radius-panel);
		border: 1px solid var(--line);
		background: var(--panel);
		color: var(--text);
		font-family: var(--font-head);
		font-size: 0.9375rem;
		cursor: pointer;
	}
	.type.on {
		background: var(--pink);
		color: var(--bg);
		border-color: var(--pink);
	}
	.mins {
		display: flex;
		align-items: center;
		justify-content: space-between;
		background: var(--board);
		border-radius: var(--radius-panel);
		padding: 10px 12px;
		box-shadow: var(--tile-edge);
	}
	.readout {
		display: flex;
		align-items: baseline;
		gap: 8px;
	}
	.unit {
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 1rem;
		letter-spacing: 2px;
		text-transform: uppercase;
		color: var(--yellow);
	}
	.less,
	.more {
		width: 52px;
		height: 52px;
		border-radius: 999px;
		font-family: var(--font-head);
		font-size: 1.375rem;
		color: var(--text);
		cursor: pointer;
	}
	.less {
		border: 1px solid var(--muted);
		background: transparent;
	}
	.more {
		border: 0;
		background: var(--pink);
	}
	.less:disabled,
	.more:disabled {
		opacity: 0.35;
	}
	.media-note {
		color: var(--yellow);
	}
	.note-line {
		margin: 0;
		font-size: 0.875rem;
		color: var(--muted);
	}
	.center {
		text-align: center;
	}
	.row {
		flex-direction: row;
		gap: 8px;
	}
	.photo-btn,
	.day select {
		flex: 1;
		height: 52px;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.9375rem;
		letter-spacing: 1px;
		text-transform: uppercase;
		color: var(--text);
		cursor: pointer;
	}
	.photo-btn {
		border: 1px dashed var(--muted);
		border-radius: var(--radius-panel);
		overflow: hidden;
	}
	.photo-btn.has {
		border-style: solid;
		border-color: var(--line);
		justify-content: flex-start;
		padding-right: 12px;
	}
	.photo-btn img {
		width: 52px;
		height: 52px;
		object-fit: cover;
	}
	.day {
		flex: 1;
		display: flex;
	}
	.day select {
		width: 100%;
		border: 1px solid var(--line);
		background: var(--panel);
		border-radius: var(--radius-panel);
		text-align: center;
		text-align-last: center;
		appearance: none;
	}
	.remove-photo {
		align-self: flex-start;
		margin-top: -12px;
	}
	.cta {
		margin-top: auto;
		padding-top: 24px;
		display: flex;
		flex-direction: column;
		gap: 10px;
		align-items: center;
	}
	.hint {
		margin: 0;
		font-family: var(--font-label);
		font-weight: 600;
		font-size: 0.875rem;
		letter-spacing: 1px;
		text-transform: uppercase;
		color: var(--muted);
		text-align: center;
	}
	.confirm {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.danger {
		color: var(--pink);
	}
</style>

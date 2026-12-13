<!--
  Daily check-in: energy (1 to 5) and "Martha day?" (mostly real food, made from scratch), one tap
  each. Each tap saves on its own. An optional meal photo. No judgement on
  any answer.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { app, photoUrl } from '#lib/app-state.svelte.ts';
	import NeonButton from '#lib/components/NeonButton.svelte';
	import Screen from '#lib/components/Screen.svelte';
	import { addDays, localDateOf, type LocalDate } from '#lib/core/dates.ts';
	import { logs, type WholeFoods } from '#lib/logs.svelte.ts';
	import { checkInLine } from '#lib/messages.ts';

	const today = localDateOf(new Date(), app.profile?.time_zone);
	const asked = page.url.searchParams.get('date');
	const recent = [today, addDays(today, -1), addDays(today, -2)];
	const date: LocalDate = asked && recent.includes(asked) ? asked : today;
	const dayName = date === today ? 'today' : date === recent[1] ? 'yesterday' : new Date(`${date}T12:00:00`).toLocaleDateString('en-AU', { weekday: 'long' });

	// Arriving straight from logging a session: finishing goes on to the celebration.
	const afterLog = page.url.searchParams.get('after') === 'log';
	const home = afterLog ? '/?logged=1' : '/';

	const existing = logs.checkIns.find((c) => c.user_id === app.userId && c.date === date);
	let energy = $state<number | null>(existing?.energy ?? null);
	let wholeFoods = $state<WholeFoods | null>(existing?.whole_foods ?? null);
	let preview = $state<string | null>(null);
	let line = $state('');

	$effect(() => {
		if (existing?.photo_path && !preview) void photoUrl('log-photos', existing.photo_path).then((u) => (preview = preview ?? u));
	});

	const FOODS: { value: WholeFoods; label: string }[] = [
		{ value: 'yes', label: 'Martha day' },
		{ value: 'partly', label: 'Half Martha' },
		{ value: 'no', label: 'Not today' }
	];

	async function save(photo?: File) {
		await logs.saveCheckIn({ date, energy, wholeFoods, photo });
		line = checkInLine(energy, wholeFoods);
	}

	function setEnergy(n: number) {
		energy = n;
		void save();
	}
	function setFoods(v: WholeFoods) {
		wholeFoods = v;
		void save();
	}
	function pickPhoto(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (!file) return;
		preview = URL.createObjectURL(file);
		void save(file);
	}
</script>

<Screen title="Check-in" back={home}>
	{#if afterLog}<p class="logged">Session logged. Two quick taps while you're here.</p>{/if}
	<section class="q">
		<h2 class="label" id="energy">Energy {dayName}</h2>
		<div class="scale" role="radiogroup" aria-labelledby="energy">
			{#each [1, 2, 3, 4, 5] as n (n)}
				<button type="button" role="radio" aria-checked={energy === n} class:on={energy === n} onclick={() => setEnergy(n)}>{n}</button>
			{/each}
		</div>
		<div class="ends label"><span>Flat</span><span>Flying</span></div>
	</section>

	<section class="q">
		<h2 class="label" id="foods">Martha day{dayName === 'today' ? '' : ` ${dayName}`}?</h2>
		<p class="hint">Mostly real food, made from scratch. Soup, a salad, a loaf, proper porridge. Packets can sit this one out.</p>
		<div class="foods" role="radiogroup" aria-labelledby="foods">
			{#each FOODS as f (f.value)}
				<button type="button" role="radio" aria-checked={wholeFoods === f.value} class:on={wholeFoods === f.value} onclick={() => setFoods(f.value)}>
					{f.label}
				</button>
			{/each}
		</div>
	</section>

	<label class="photo-btn" class:has={!!preview}>
		{#if preview}
			<img src={preview} alt="" />
			<span>Change meal photo</span>
		{:else}
			<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"
				><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg
			>
			<span>Meal photo (optional)</span>
		{/if}
		<input type="file" accept="image/*" onchange={pickPhoto} class="visually-hidden" />
	</label>

	<p class="line" aria-live="polite">{line}</p>

	<div class="cta">
		{#if afterLog && energy === null && wholeFoods === null}
			<button type="button" class="text-button skip" onclick={() => goto(home, { replace: true })}>Skip for now</button>
		{/if}
		<NeonButton type="button" onclick={() => goto(home, { replace: true })}>Done</NeonButton>
	</div>
</Screen>

<style>
	.logged {
		margin: 0 0 4px;
		font-weight: 600;
		color: var(--cyan);
	}
	.skip {
		align-self: center;
	}
	.q {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	h2 {
		margin: 0;
	}
	.scale {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 8px;
	}
	.foods {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
	}
	.scale button,
	.foods button {
		height: 56px;
		border-radius: var(--radius-panel);
		border: 1px solid var(--line);
		background: var(--panel);
		color: var(--text);
		font-family: var(--font-head);
		font-size: 1rem;
		cursor: pointer;
	}
	.scale button {
		font-family: var(--font-digits);
		font-weight: 800;
		font-size: 1.75rem;
	}
	.scale button.on,
	.foods button.on {
		background: var(--cyan);
		border-color: var(--cyan);
		color: var(--bg);
		box-shadow: var(--glow-cyan);
	}
	.hint {
		margin: 0;
		font-size: 0.875rem;
		color: var(--muted);
	}
	.ends {
		display: flex;
		justify-content: space-between;
	}
	.photo-btn {
		height: 56px;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		border: 1px dashed var(--muted);
		border-radius: var(--radius-panel);
		overflow: hidden;
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 0.9375rem;
		letter-spacing: 1px;
		text-transform: uppercase;
		cursor: pointer;
	}
	.photo-btn.has {
		border-style: solid;
		border-color: var(--line);
		justify-content: flex-start;
	}
	.photo-btn img {
		width: 56px;
		height: 56px;
		object-fit: cover;
	}
	.line {
		margin: 0;
		min-height: 1.5em;
		text-align: center;
		color: var(--yellow);
		font-weight: 600;
	}
	.cta {
		margin-top: auto;
	}
</style>

<!--
  Log a Martha day, from the Log screen. Best done in the evening, once you
  know how the day's cooking went. One tap, a day, and an optional meal
  photo. No judgement on any answer.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { app, photoUrl } from '#lib/app-state.svelte.ts';
	import NeonButton from '#lib/components/NeonButton.svelte';
	import type { LocalDate } from '#lib/core/dates.ts';
	import { logs, type WholeFoods } from '#lib/logs.svelte.ts';

	let { days, startDay }: { days: { date: LocalDate; label: string }[]; startDay: LocalDate } = $props();

	// svelte-ignore state_referenced_locally
	let date = $state<LocalDate>(startDay);
	const existing = $derived(logs.allCheckIns.find((c) => c.user_id === app.userId && c.date === date));
	let choice = $state<WholeFoods | null>(null);
	let photo = $state<File | null>(null);
	let preview = $state<string | null>(null);
	let busy = $state(false);

	// Changing the day shows what's already logged for it.
	$effect(() => {
		choice = existing?.whole_foods ?? null;
		photo = null;
		preview = null;
		if (existing?.photo_path) void photoUrl('log-photos', existing.photo_path).then((u) => (preview = photo ? preview : u));
	});

	const FOODS: { value: WholeFoods; label: string }[] = [
		{ value: 'yes', label: 'Martha day' },
		{ value: 'partly', label: 'Half Martha' },
		{ value: 'no', label: 'Not today' }
	];

	function pickPhoto(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (!file) return;
		photo = file;
		preview = URL.createObjectURL(file);
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (busy || !choice) return;
		busy = true;
		await logs.saveCheckIn({ date, wholeFoods: choice, photo });
		await goto(`/?martha=${choice}`, { replace: true });
	}
</script>

<form onsubmit={save}>
	<section>
		<h2 class="label" id="foods">Was it a Martha day?</h2>
		<p class="hint">Mostly real food, made from scratch. Soup, a salad, a loaf, proper porridge. Packets can sit this one out. Need an idea? Try <a href="/kitchen">Chet's Kitchen</a>.</p>
		<div class="foods" role="radiogroup" aria-labelledby="foods">
			{#each FOODS as f (f.value)}
				<button type="button" role="radio" aria-checked={choice === f.value} class:on={choice === f.value} onclick={() => (choice = f.value)}>
					{f.label}
				</button>
			{/each}
		</div>
	</section>

	<section class="row">
		<label class="photo-btn" class:has={!!preview}>
			{#if preview}
				<img src={preview} alt="" />
				<span>Change photo</span>
			{:else}
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"
					><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg
				>
				<span>Meal photo</span>
			{/if}
			<input type="file" accept="image/*" onchange={pickPhoto} class="visually-hidden" />
		</label>
		<label class="day">
			<span class="visually-hidden">Which day</span>
			<select bind:value={date}>
				{#each days as d (d.date)}
					<option value={d.date}>{d.label}</option>
				{/each}
			</select>
		</label>
	</section>

	<div class="cta">
		<NeonButton type="submit" disabled={busy || !choice}>{existing?.whole_foods ? 'Save it' : 'Log it'}</NeonButton>
	</div>
</form>

<style>
	form {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 22px;
		padding: 20px 20px 24px;
	}
	section {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	h2 {
		margin: 0;
	}
	.hint {
		margin: 0;
		font-size: 0.875rem;
		color: var(--muted);
	}
	.foods {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
	}
	.foods button {
		height: 56px;
		border-radius: var(--radius-panel);
		border: 1px solid var(--line);
		background: var(--panel);
		color: var(--text);
		font-family: var(--font-head);
		font-size: 0.9375rem;
		cursor: pointer;
	}
	.foods button.on {
		background: var(--pink);
		border-color: var(--pink);
		color: var(--bg);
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
		border-radius: var(--radius-panel);
		background: var(--panel);
		text-align: center;
	}
	.cta {
		margin-top: auto;
	}
</style>

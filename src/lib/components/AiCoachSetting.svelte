<!-- The AI Coach Chet switch on the Me screen. Off until each person turns it on. -->
<script lang="ts">
	import { app } from '#lib/app-state.svelte.ts';
	import { aiCoach } from '#lib/ai-coach.svelte.ts';
	import { supabase } from '#lib/supabase.ts';

	let on = $state(app.profile?.ai_coach ?? false);
	let saveError = $state('');
	let dog = $state(app.profile?.dog_name ?? '');
	let dogSaved = $state(false);

	async function saveDog() {
		if (!app.userId) return;
		const value = dog.trim().slice(0, 40) || null;
		if (value === (app.profile?.dog_name ?? null)) return;
		saveError = '';
		const { error } = await supabase.from('profiles').update({ dog_name: value }).eq('id', app.userId);
		if (error) {
			saveError = "That didn't save. Check your connection and try again.";
			return;
		}
		if (app.profile) app.profile.dog_name = value;
		dogSaved = true;
	}

	async function save(next: boolean) {
		if (!app.userId) return;
		on = next;
		saveError = '';
		const { error } = await supabase.from('profiles').update({ ai_coach: next }).eq('id', app.userId);
		if (error) {
			on = !next;
			saveError = "That didn't save. Check your connection and try again.";
			return;
		}
		if (app.profile) app.profile.ai_coach = next;
		if (!next) aiCoach.clear();
	}
</script>

<details class="panel">
	<summary>
		<span class="label">AI Coach Chet</span>
		<span class="state">{on ? 'On' : 'Off'}{dog.trim() ? ` · ${dog.split(',')[0].trim()}` : ''}</span>
	</summary>
	<label class="switch">
		<input type="checkbox" checked={on} onchange={(e) => save(e.currentTarget.checked)} />
		<span>Fresh lines from Coach Chet</span>
	</label>
	<p class="hint">
		With this on, Chet's line on Home is written fresh by an AI service, using your name, sessions, streak and targets. Friends who have it on
		may be mentioned by name, and so may your dog. Never weight, photos or check-ins. With it off, nothing about you is sent and Chet uses his written lines.
	</p>
	<label class="dog">
		<span>Your dog's name (optional)</span>
		<input class="input" type="text" maxlength="40" autocomplete="off" placeholder="Nutmeg, Nutty" bind:value={dog} onblur={saveDog} oninput={() => (dogSaved = false)} />
	</label>
	<p class="hint">Chet mentions your dog now and then, mostly after a walk. Add a nickname after a comma.{dogSaved ? ' Saved.' : ''}</p>
	{#if saveError}<p class="error" role="alert">{saveError}</p>{/if}
</details>

<style>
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
	.switch {
		margin-top: 12px;
	}
	.switch {
		display: flex;
		align-items: center;
		gap: 12px;
		font-weight: 600;
	}
	.switch input {
		width: 22px;
		height: 22px;
		accent-color: var(--pink);
	}
	.dog {
		display: grid;
		gap: 6px;
		margin-top: 16px;
		font-weight: 600;
	}
	.hint {
		margin: 8px 0 0;
		font-size: 0.8125rem;
		color: var(--muted);
	}
	.error {
		margin: 8px 0 0;
		color: var(--orange, #ff7a1a);
	}
</style>

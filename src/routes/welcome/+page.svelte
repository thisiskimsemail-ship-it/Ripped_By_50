<!-- First-time setup, and later "edit profile": name, photo, time zone. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { app } from '#lib/app-state.svelte.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import NeonButton from '#lib/components/NeonButton.svelte';
	import NotificationSettings from '#lib/components/NotificationSettings.svelte';
	import AiCoachSetting from '#lib/components/AiCoachSetting.svelte';
	import Screen from '#lib/components/Screen.svelte';
	import { DEFAULT_TIME_ZONE } from '#lib/core/dates.ts';
	import { shrinkImage } from '#lib/images.ts';
	import { loadPreset } from '#lib/presets.ts';
	import { supabase } from '#lib/supabase.ts';
	import { version } from '$app/env';

	// The build's version is the time it was made. Shown so you can tell which one you have.
	const built = new Date(Number(version));
	const builtAt = Number.isNaN(built.getTime())
		? version
		: built.toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

	const detected = Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TIME_ZONE;
	const firstTime = !app.profile?.display_name;

	// Google sign-in gives us a name, so start with their first name.
	const googleName = String(app.session?.user.user_metadata?.full_name ?? '').trim().split(/\s+/)[0] ?? '';
	let name = $state(app.profile?.display_name || googleName);
	const startZone = firstTime ? detected : (app.profile?.time_zone ?? detected);
	let timeZone = $state(startZone);
	let photo = $state<File | null>(null);
	let preview = $state<string | null>(null);
	let busy = $state(false);
	let error = $state('');

	const zones = Array.from(
		new Set([
			startZone,
			detected,
			'Australia/Melbourne',
			'Australia/Sydney',
			'Australia/Brisbane',
			'Australia/Adelaide',
			'Australia/Perth',
			'Australia/Hobart',
			'Australia/Darwin',
			'Pacific/Auckland'
		])
	);

	const next = $derived(page.url.searchParams.get('next') ?? '/');

	// A photo the owner loaded for this person before they signed in.
	// Shown straight away; saved as their own avatar when they tap Let's go.
	onMount(() => {
		if (!firstTime || app.profile?.photo_path) return;
		let cancelled = false;
		void loadPreset('avatar').then((blob) => {
			if (!blob || cancelled || photo) return;
			photo = new File([blob], 'preset.jpg', { type: blob.type || 'image/jpeg' });
			preview = URL.createObjectURL(photo);
		});
		return () => {
			cancelled = true;
		};
	});

	function pick(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (!file) return;
		photo = file;
		if (preview) URL.revokeObjectURL(preview);
		preview = URL.createObjectURL(file);
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!app.userId) return;
		busy = true;
		error = '';
		try {
			let photo_path = app.profile?.photo_path ?? null;
			if (photo) {
				const blob = await shrinkImage(photo, 512);
				const path = `${app.userId}/avatar-${Date.now()}.jpg`;
				const { error: upErr } = await supabase.storage
					.from('avatars')
					.upload(path, blob, { contentType: 'image/jpeg' });
				if (upErr) throw upErr;
				photo_path = path;
			}
			const { error: dbErr } = await supabase
				.from('profiles')
				.update({ display_name: name.trim(), time_zone: timeZone, photo_path, updated_at: new Date().toISOString() })
				.eq('id', app.userId);
			if (dbErr) throw dbErr;
			await app.load();
			await goto(firstTime ? next : '/', { replace: firstTime });
		} catch {
			error = "That didn't save. Check your connection and try again.";
		} finally {
			busy = false;
		}
	}
</script>

<Screen title={firstTime ? 'Welcome' : 'Me'} back={firstTime ? undefined : '/'}>
	{#if firstTime}
		<h2 class="headline">First, the <span class="glow">basics.</span></h2>
	{/if}

	<form onsubmit={save}>
		<div class="photo">
			{#if preview}
				<img src={preview} alt="" />
			{:else}
				<Avatar name={name || '?'} path={app.profile?.photo_path ?? null} size={88} />
			{/if}
			<label class="text-button">
				{preview || app.profile?.photo_path ? 'Change photo' : 'Add a photo'}
				<input class="visually-hidden" type="file" accept="image/*" onchange={pick} />
			</label>
		</div>

		<label class="field">
			<span class="label">Your name</span>
			<input class="input" required maxlength="40" autocomplete="given-name" bind:value={name} placeholder="What your friends call you" />
		</label>

		<label class="field">
			<span class="label">Time zone</span>
			<select class="input" bind:value={timeZone}>
				{#each zones as z (z)}<option value={z}>{z.replace('_', ' ')}</option>{/each}
			</select>
			<span class="hint">Your days and weeks run on this clock.</span>
		</label>

		{#if error}<p class="error" role="alert">{error}</p>{/if}
		<NeonButton type="submit" disabled={busy || !name.trim()}>{busy ? 'Saving…' : firstTime ? "Let's go" : 'Save'}</NeonButton>
	</form>

	{#if !firstTime}
		<nav class="go" aria-label="Your set-up">
			<a class="panel" href="/badges"><span class="label">Your badges</span><span>What you've earned, and what's next.</span></a>
			<a class="panel" href="/chet"><span class="label">Meet Chet</span><span>Where your coach came from.</span></a>
			<a class="panel" href="/routines"><span class="label">Chet's routines</span><span>Thirty simple sessions. Pick one, press go.</span></a>
			<a class="panel" href="/kitchen"><span class="label">Chet's Kitchen</span><span>From-scratch recipes for Martha days.</span></a>
			<a class="panel" href="/targets"><span class="label">Your targets</span><span>What a good week looks like for you.</span></a>
			<a class="panel" href="/group"><span class="label">Your group</span><span>Who's in, and the invite link.</span></a>
		</nav>
		<NotificationSettings />
		<AiCoachSetting />
		<a class="panel health-link" href="/health">
			<span class="label">Apple Health</span>
			<span>Send your watch workouts here automatically.</span>
		</a>
		<button class="text-button signout" onclick={() => app.signOut()}>Sign out</button>
		<p class="version">Version {builtAt}</p>
	{/if}
</Screen>

<style>
	form {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.photo {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.photo img {
		width: 88px;
		height: 88px;
		border-radius: 50%;
		object-fit: cover;
		box-shadow: 0 0 0 2px var(--cyan), 0 0 10px rgba(34, 225, 255, 0.4);
	}
	.hint {
		color: var(--muted);
		font-size: 0.875rem;
	}
	.signout {
		align-self: center;
		color: var(--muted);
	}
	.go {
		display: grid;
		gap: 12px;
	}
	.go a,
	.health-link {
		display: flex;
		flex-direction: column;
		gap: 6px;
		color: inherit;
		text-decoration: none;
	}
	.version {
		margin: 0;
		text-align: center;
		font-size: 0.8125rem;
		color: var(--muted);
	}
</style>

<!-- The group: who's in, the season, and the invite link + QR code. -->
<script lang="ts">
	import { page } from '$app/state';
	import { app } from '#lib/app-state.svelte.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import NeonButton from '#lib/components/NeonButton.svelte';
	import Screen from '#lib/components/Screen.svelte';
	import Banner from '#lib/components/Banner.svelte';
	import { daysBetween } from '#lib/core/dates.ts';
	import { shrinkImage } from '#lib/images.ts';
	import { supabase } from '#lib/supabase.ts';
	import QRCode from 'qrcode';

	const justMade = page.url.searchParams.get('new') === '1';

	const link = $derived(app.group ? `${location.origin}/join?code=${app.group.invite_code}` : '');
	let qr = $state('');
	let copied = $state(false);
	let resetting = $state(false);

	$effect(() => {
		const l = link;
		if (!l) return;
		// Dark squares on light: the most reliable for phone cameras to scan.
		void QRCode.toDataURL(l, { margin: 2, width: 480, color: { dark: '#0D0B1A', light: '#F5F2FF' } }).then((u) => (qr = u));
	});

	async function share() {
		const text = `Join me on Ripped by 50. Ten minutes a day, every day.`;
		if (navigator.share) {
			try {
				await navigator.share({ title: 'Ripped by 50', text, url: link });
				return;
			} catch {
				/* cancelled: fall through to copy */
			}
		}
		await navigator.clipboard.writeText(link);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}

	async function resetCode() {
		if (!app.group) return;
		if (!confirm('Make a new invite code? The old link and QR code will stop working.')) return;
		resetting = true;
		await supabase.rpc('reset_invite_code', { gid: app.group.id });
		await app.load();
		resetting = false;
	}

	let uploading = $state(false);
	let bannerError = $state('');

	async function pickBanner(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (!file || !app.group) return;
		uploading = true;
		bannerError = '';
		try {
			const blob = await shrinkImage(file, 2000, 0.85);
			const path = `${app.group.id}/banner-${Date.now()}.jpg`;
			const { error: upErr } = await supabase.storage.from('group-media').upload(path, blob, { contentType: 'image/jpeg' });
			if (upErr) throw upErr;
			const { error: dbErr } = await supabase.from('groups').update({ banner_path: path }).eq('id', app.group.id);
			if (dbErr) throw dbErr;
			await app.load();
		} catch {
			bannerError = "The banner didn't upload. Try again.";
		} finally {
			uploading = false;
		}
	}

	const s = $derived(app.season);
</script>

<Screen title={app.group?.name ?? 'Group'} back="/">
	<Banner path={app.group?.banner_path ?? null} />
	{#if app.myRole === 'owner'}
		<label class="text-button banner-button">
			{uploading ? 'Uploading…' : app.group?.banner_path ? 'Change the banner' : 'Add a banner photo'}
			<input class="visually-hidden" type="file" accept="image/*" onchange={pickBanner} disabled={uploading} />
		</label>
		{#if bannerError}<p class="error" role="alert">{bannerError}</p>{/if}
	{/if}

	{#if justMade}
		<h2 class="headline">Group made. <span class="glow">Now the hard part.</span></h2>
		<p class="muted">Getting someone else to join. Send them the link or let them scan the code.</p>
	{/if}

	<section class="panel invite">
		<h2 class="label">Invite a friend</h2>
		{#if qr}<img class="qr" src={qr} alt="QR code for the invite link" width="240" height="240" />{/if}
		<p class="code">{app.group?.invite_code}</p>
		<NeonButton onclick={share}>{copied ? 'Link copied' : 'Send the invite'}</NeonButton>
		{#if app.myRole === 'owner'}
			<button class="text-button muted-button" onclick={resetCode} disabled={resetting}>
				{resetting ? 'Resetting…' : 'Reset the invite code'}
			</button>
		{/if}
	</section>

	<section class="panel">
		<h2 class="label">In the group</h2>
		<ul>
			{#each app.members as m (m.user_id)}
				<li>
					<Avatar name={m.profile.display_name} path={m.profile.photo_path} />
					<span>{m.profile.display_name || 'New member'}{m.user_id === app.userId ? ' (you)' : ''}</span>
					<a class="label badges-link" href={m.user_id === app.userId ? '/badges' : `/badges?who=${m.user_id}`}>Badges</a>
				</li>
			{/each}
		</ul>
	</section>

	{#if s}
		<section class="panel">
			<h2 class="label">{s.name}</h2>
			<p>{s.start_date} to {s.end_date} · {daysBetween(s.start_date, s.end_date) + 1} days</p>
			<p>Team goal: <strong>{s.team_goal_days}</strong> days each. Active days and rest days both count.</p>
		</section>
	{/if}
</Screen>

<style>
	p {
		margin: 0;
	}
	.muted {
		color: var(--muted);
	}
	.invite {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14px;
	}
	.invite h2 {
		align-self: flex-start;
		margin: 0;
	}
	.qr {
		width: 240px;
		height: 240px;
		border-radius: 12px;
		box-shadow: var(--tile-edge);
	}
	.code {
		font-family: var(--font-label);
		font-weight: 700;
		font-size: 1.5rem;
		letter-spacing: 6px;
		color: var(--yellow);
		text-shadow: var(--glow-yellow);
	}
	.banner-button {
		align-self: flex-start;
		margin-top: -12px;
	}
	.muted-button {
		color: var(--muted);
	}
	ul {
		list-style: none;
		margin: 10px 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	li {
		display: flex;
		align-items: center;
		gap: 12px;
		font-weight: 600;
	}
	.panel > p + p {
		margin-top: 6px;
	}
	.panel h2 {
		margin: 0 0 6px;
	}
	.badges-link {
		margin-left: auto;
		min-height: var(--tap);
		display: flex;
		align-items: center;
		color: var(--cyan);
		text-decoration: none;
	}
</style>

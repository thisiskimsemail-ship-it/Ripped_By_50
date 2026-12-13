<!-- Opened from an invite link or QR code: /join?code=ABCD2345 -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { app } from '#lib/app-state.svelte.ts';
	import NeonButton from '#lib/components/NeonButton.svelte';
	import Screen from '#lib/components/Screen.svelte';
	import { supabase } from '#lib/supabase.ts';

	const code = $derived((page.url.searchParams.get('code') ?? '').trim().toUpperCase());

	let preview = $state<{ group_name: string; member_names: string[] } | null>(null);
	let loading = $state(true);
	let busy = $state(false);
	let error = $state('');

	$effect(() => {
		const c = code;
		loading = true;
		preview = null;
		if (!c) {
			loading = false;
			return;
		}
		void supabase
			.rpc('preview_invite', { code: c })
			.maybeSingle<{ group_name: string; member_names: string[] }>()
			.then(({ data }) => {
				preview = data;
				loading = false;
			});
	});

	const already = $derived(app.group !== null);

	async function join() {
		busy = true;
		error = '';
		const { error: err } = await supabase.rpc('join_group', { code });
		if (err) {
			busy = false;
			error = "Couldn't join. The code may have been reset, so ask for a fresh link.";
			return;
		}
		await app.load();
		busy = false;
		await goto('/targets?first=1', { replace: true });
	}

	function names(list: string[]) {
		const n = list.filter(Boolean);
		if (n.length <= 1) return n.join('');
		return `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
	}
</script>

<Screen title="Invite" back={already ? '/' : '/group/new'}>
	{#if loading}
		<p class="muted">Checking the invite…</p>
	{:else if !preview}
		<h2 class="headline">That invite <span class="glow">didn't work.</span></h2>
		<p class="muted">The code may have been reset. Ask whoever sent it for a fresh link.</p>
	{:else}
		<p class="label">You've been invited to</p>
		<h2 class="headline glowing">{preview.group_name}</h2>
		<p>{names(preview.member_names)} {preview.member_names.length === 1 ? 'is' : 'are'} already in. Ten minutes a day, every day. Together.</p>
		{#if already && app.group?.name === preview.group_name}
			<p class="muted">You're already in this group.</p>
			<NeonButton onclick={() => goto('/')}>Go home</NeonButton>
		{:else}
			{#if already}
				<p class="muted">You're in {app.group?.name} already. For now the app shows one group at a time; the one you joined first.</p>
			{/if}
			{#if error}<p class="error" role="alert">{error}</p>{/if}
			<NeonButton onclick={join} disabled={busy}>{busy ? 'Joining…' : "I'm in"}</NeonButton>
		{/if}
	{/if}
</Screen>

<style>
	p {
		margin: 0;
	}
	.muted {
		color: var(--muted);
	}
	.glowing {
		color: var(--cyan);
		text-shadow: var(--glow-cyan);
	}
</style>

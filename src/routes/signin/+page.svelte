<!--
  Passwordless sign-in. We email a 6-digit code rather than relying on the
  link: on iPhone, a link opens Safari, not the home-screen app, so the app
  would never see the sign-in. Typing the code keeps it inside the app.
  The same email also has a link, for anyone on a computer.
  Google sign-in is the other door: Google sends the person back here, and
  Supabase finishes the sign-in from the address bar (PKCE flow).
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { app } from '#lib/app-state.svelte.ts';
	import NeonButton from '#lib/components/NeonButton.svelte';
	import Stripes from '#lib/components/Stripes.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import { supabase } from '#lib/supabase.ts';

	let email = $state('');
	let code = $state('');
	let step = $state<'email' | 'code'>('email');
	let busy = $state(false);
	let error = $state('');

	const next = $derived(page.url.searchParams.get('next') ?? '/');

	async function sendCode(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		busy = true;
		const { error: err } = await supabase.auth.signInWithOtp({
			email: email.trim(),
			options: {
				shouldCreateUser: true,
				emailRedirectTo: `${location.origin}${next}`
			}
		});
		busy = false;
		if (err) {
			error = err.status === 429
				? 'Too many codes asked for. Give it a minute, then try again.'
				: "That didn't send. Check the email address and try again.";
			return;
		}
		step = 'code';
	}

	async function withGoogle() {
		error = '';
		busy = true;
		const { error: err } = await supabase.auth.signInWithOAuth({
			provider: 'google',
			options: { redirectTo: `${location.origin}/signin?next=${encodeURIComponent(next)}` }
		});
		// On success the browser leaves for Google, so we only get here on failure.
		if (err) {
			busy = false;
			error = "Google sign-in didn't start. Try again, or use your email.";
		}
	}

	async function checkCode(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		busy = true;
		const { error: err } = await supabase.auth.verifyOtp({
			email: email.trim(),
			token: code.replace(/\s/g, ''),
			type: 'email'
		});
		if (err) {
			busy = false;
			error = "That code didn't work. Check it and try again, or send a new one.";
			return;
		}
		await app.load();
		busy = false;
		await goto(next, { replace: true });
	}
</script>

<header class="top"><Wordmark /></header>
<Stripes />

<main>
	{#if step === 'email'}
		<h1 class="headline">Sign in.<br /><span class="glow">No passwords.</span></h1>
		<p>Use your Google account, or pop in your email and we'll send you a sign-in link.</p>
		<button class="google" type="button" onclick={withGoogle} disabled={busy}>
			<svg viewBox="0 0 48 48" aria-hidden="true" width="20" height="20">
				<path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"/>
				<path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.1 5.3-4.6 7l7.2 5.6c4.2-3.9 7.1-9.6 7.1-17.1z"/>
				<path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.8l7.9-6.2z"/>
				<path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.2-5.6c-2 1.4-4.7 2.3-8.7 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/>
			</svg>
			Continue with Google
		</button>
		<p class="or" aria-hidden="true"><span>or</span></p>
		<form onsubmit={sendCode}>
			<label class="field">
				<span class="label">Email</span>
				<input
					class="input"
					type="email"
					autocomplete="email"
					inputmode="email"
					required
					bind:value={email}
					placeholder="you@example.com"
				/>
			</label>
			{#if error}<p class="error" role="alert">{error}</p>{/if}
			<NeonButton type="submit" disabled={busy || !email.includes('@')}>
				{busy ? 'Sending…' : 'Email me a link'}
			</NeonButton>
		</form>
	{:else}
		<h1 class="headline">Check your <span class="glow">email.</span></h1>
		<p>It's on its way to <strong>{email}</strong>. Probably filed next to a newsletter you'll never read.</p>
		<p>Tap the link in it to sign in. If the email has a code, type it here instead.</p>
		<form onsubmit={checkCode}>
			<label class="field">
				<span class="label">Code from the email</span>
				<input
					class="input code"
					type="text"
					inputmode="numeric"
					autocomplete="one-time-code"
					pattern="[0-9 ]*"
					maxlength="10"
					required
					bind:value={code}
					placeholder="123456"
				/>
			</label>
			{#if error}<p class="error" role="alert">{error}</p>{/if}
			<NeonButton type="submit" disabled={busy || code.replace(/\s/g, '').length < 6}>
				{busy ? 'Checking…' : 'Sign in'}
			</NeonButton>
		</form>
		<button class="text-button" onclick={() => ((step = 'email'), (code = ''), (error = ''))}>
			Wrong email, or send a new code
		</button>
	{/if}
</main>

<style>
	.top {
		padding: 20px 20px 12px;
	}
	main {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 40px 20px 32px;
	}
	p {
		margin: 0;
		color: var(--muted);
	}
	strong {
		color: var(--text);
	}
	form {
		display: flex;
		flex-direction: column;
		gap: 16px;
		margin-top: 8px;
	}
	.google {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12px;
		width: 100%;
		min-height: 56px;
		margin-top: 8px;
		border: 2px solid var(--cyan);
		border-radius: 999px;
		background: transparent;
		color: var(--text);
		font-family: var(--font-head);
		font-size: 1rem;
		text-transform: uppercase;
		cursor: pointer;
	}
	.google svg {
		background: #fff;
		border-radius: 50%;
		padding: 4px;
		box-sizing: content-box;
	}
	.google:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.or {
		display: flex;
		align-items: center;
		gap: 12px;
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 2px;
		font-size: 0.8rem;
	}
	.or::before,
	.or::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--line);
	}
	.code {
		font-family: var(--font-digits);
		font-weight: 800;
		font-size: 2rem;
		letter-spacing: 8px;
		text-align: center;
	}
</style>

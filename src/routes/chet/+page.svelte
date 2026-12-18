<!--
  Meet Chet: Coach Chet's backstory (Kim, 19 Dec 2026), with links to his
  routines and his kitchen. Opened by tapping his picture on Home, or from Me.
  Chet is an original character; nothing here refers to a real person.
-->
<script lang="ts">
	import { COACH_NAME, COACH_PHOTO } from '#lib/coach.ts';
	import Screen from '#lib/components/Screen.svelte';
	import { STORY } from '../../../supabase/functions/_shared/chet-story.ts';
</script>

<Screen title="Meet Chet" back="/">
	<div class="hero">
		<img src={COACH_PHOTO} alt={COACH_NAME} width="320" height="320" />
		<h2 class="headline">Chet <span class="glow">Flexley.</span></h2>
		<p class="label">Coach · Disco veteran · Bread baker</p>
	</div>

	{#each STORY as part, i (i)}
		<section>
			<h3 class="label">{part.title}</h3>
			<p>{part.text}</p>
		</section>
	{/each}

	<nav class="go" aria-label="More from Chet">
		<a class="panel" href="/routines"><span class="label">Chet's routines</span><span>Thirty simple sessions. Pick one, press go.</span></a>
		<a class="panel" href="/kitchen"><span class="label">Chet's Kitchen</span><span>From-scratch recipes for Martha days.</span></a>
	</nav>
</Screen>

<style>
	.hero {
		text-align: center;
	}
	.hero img {
		width: 100%;
		height: auto;
		max-width: 320px;
		aspect-ratio: 1;
		object-fit: cover;
		border-radius: var(--radius-panel);
		box-shadow: 0 0 0 2px var(--pink), 0 0 28px rgba(255, 46, 136, 0.45);
	}
	.hero h2 {
		margin: 16px 0 4px;
	}
	.hero .label {
		margin: 0;
		color: var(--cyan);
	}
	section {
		margin-top: 22px;
	}
	h3 {
		margin: 0 0 6px;
		color: var(--pink);
		font-size: 1rem;
	}
	section p {
		margin: 0;
		line-height: 1.5;
	}
	.go {
		display: grid;
		gap: 10px;
		margin-top: 26px;
	}
	.go a {
		display: grid;
		gap: 2px;
		color: var(--text);
		text-decoration: none;
	}
	.go .label {
		color: var(--cyan);
	}
</style>

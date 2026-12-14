<!--
  The old check-in screen. Energy is now asked on Home first thing, and a
  Martha day is logged from the Log screen. Old links land here and move on.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';

	onMount(() => void goto('/', { replace: true }));
</script>

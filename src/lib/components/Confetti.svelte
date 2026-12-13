<!--
  Neon confetti, drawn on a see-through layer over the screen.
  `big` is the milestone shower; otherwise a one-second burst.
  A tap anywhere ends it. With Reduce Motion on, nothing is drawn.
-->
<script lang="ts">
	import { onMount } from 'svelte';

	let { big = false, ondone }: { big?: boolean; ondone?: () => void } = $props();

	let canvas = $state<HTMLCanvasElement>();
	let show = $state(true);

	const COLOURS = ['#ff2e88', '#22e1ff', '#f5ff3d', '#ff7a1a', '#ffffff'];

	onMount(() => {
		if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) {
			show = false;
			ondone?.();
			return;
		}
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const dpr = Math.min(2, devicePixelRatio || 1);
		const W = innerWidth;
		const H = innerHeight;
		canvas.width = W * dpr;
		canvas.height = H * dpr;
		ctx.scale(dpr, dpr);

		const life = big ? 3600 : 1100;
		const pieces = Array.from({ length: big ? 130 : 44 }, () => {
			const angle = big ? Math.PI / 2 + (Math.random() - 0.5) * 0.9 : -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
			const speed = big ? 2 + Math.random() * 3 : 6 + Math.random() * 7;
			return {
				x: big ? Math.random() * W : W / 2 + (Math.random() - 0.5) * 60,
				y: big ? -20 - Math.random() * H * 0.6 : H * 0.42,
				vx: Math.cos(angle) * speed,
				vy: Math.sin(angle) * speed,
				w: 6 + Math.random() * 6,
				h: 8 + Math.random() * 8,
				spin: Math.random() * Math.PI,
				dspin: (Math.random() - 0.5) * 0.4,
				colour: COLOURS[Math.floor(Math.random() * COLOURS.length)]
			};
		});

		let frame = 0;
		let stopped = false;
		const start = performance.now();
		const stop = () => {
			if (stopped) return;
			stopped = true;
			cancelAnimationFrame(frame);
			removeEventListener('pointerdown', stop);
			show = false;
			ondone?.();
		};
		const draw = (now: number) => {
			const t = now - start;
			if (t > life) return stop();
			ctx.clearRect(0, 0, W, H);
			// Fade out over the last 400ms.
			ctx.globalAlpha = Math.min(1, (life - t) / 400);
			for (const p of pieces) {
				p.vy += big ? 0.03 : 0.35;
				p.vx *= 0.99;
				p.x += p.vx;
				p.y += p.vy;
				p.spin += p.dspin;
				ctx.save();
				ctx.translate(p.x, p.y);
				ctx.rotate(p.spin);
				ctx.fillStyle = p.colour;
				ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.spin * 1.3)));
				ctx.restore();
			}
			frame = requestAnimationFrame(draw);
		};
		frame = requestAnimationFrame(draw);
		// Let the tap that started it pass before listening for the tap that ends it.
		const arm = setTimeout(() => addEventListener('pointerdown', stop), 250);
		return () => {
			clearTimeout(arm);
			stopped = true;
			cancelAnimationFrame(frame);
			removeEventListener('pointerdown', stop);
		};
	});
</script>

{#if show}<canvas bind:this={canvas} aria-hidden="true"></canvas>{/if}

<style>
	canvas {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100dvh;
		pointer-events: none;
		z-index: 60;
	}
</style>

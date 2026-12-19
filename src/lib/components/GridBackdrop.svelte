<script lang="ts">
	import { onMount } from 'svelte';
	import { GRID_SIZE } from '$lib/design/grid';
	import { readFieldPalette } from '$lib/design/field-theme';

	let {
		isLight,
		anchorSelector
	}: {
		isLight?: boolean;
		anchorSelector?: string;
	} = $props();

	let canvasEl: HTMLCanvasElement | undefined = $state();
	let systemLight = $state(false);
	let raf = 0;
	let width = 0;
	let height = 0;
	let dpr = 1;
	let ctx: CanvasRenderingContext2D | null = null;
	let anchorDocX: number | null = null;
	let anchorDocY: number | null = null;

	const RED = '#ff3b30';
	const DARK_BG = '#050508';
	const LIGHT_BG = '#f7f5ee';

	function mod(value: number, divisor: number): number {
		return ((value % divisor) + divisor) % divisor;
	}

	function measureAnchor(): void {
		if (!anchorSelector) {
			anchorDocX = null;
			anchorDocY = null;
			return;
		}
		const el = document.querySelector(anchorSelector);
		if (!el) {
			anchorDocX = null;
			anchorDocY = null;
			return;
		}
		const rect = el.getBoundingClientRect();
		anchorDocX = rect.left + window.scrollX;
		anchorDocY = rect.top + window.scrollY;
	}

	function resize(): void {
		if (!canvasEl) return;
		width = window.innerWidth;
		height = window.innerHeight;
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvasEl.width = Math.max(1, Math.round(width * dpr));
		canvasEl.height = Math.max(1, Math.round(height * dpr));
		ctx = canvasEl.getContext('2d');
		measureAnchor();
	}

	function drawPlus(x: number, y: number, size: number, live: string, ink: string): void {
		if (!ctx) return;
		ctx.fillStyle = live;
		ctx.fillRect(x, y, size + 0.5, size + 0.5);
		if (size >= 2.6) {
			const arm = size * 0.22;
			const thickness = Math.max(1.4, size * 0.075);
			const cx = x + size / 2;
			const cy = y + size / 2;
			ctx.fillStyle = ink;
			ctx.fillRect(cx - thickness / 2, cy - arm, thickness, arm * 2);
			ctx.fillRect(cx - arm, cy - thickness / 2, arm * 2, thickness);
		}
	}

	function drawMinus(x: number, y: number, size: number, live: string, alpha: number): void {
		if (!ctx) return;
		const w = Math.max(6, size * 0.34);
		const h = Math.max(1.8, size * 0.075);
		ctx.globalAlpha = alpha;
		ctx.fillStyle = live;
		ctx.fillRect(x + (size - w) / 2, y + (size - h) / 2, w, h);
		ctx.globalAlpha = 1;
	}

	function draw(now: number): void {
		if (!ctx || !width || !height) return;
		const cell = GRID_SIZE;
		const light = isLight ?? systemLight;
		const live = RED;
		const ink = light ? LIGHT_BG : DARK_BG;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.fillStyle = ink;
		ctx.fillRect(0, 0, width, height);

		// Align the background field to the page anchor's exact cell grid,
		// and move it with the document as the page scrolls.
		const scrollX = window.scrollX;
		const scrollY = window.scrollY;
		const anchorX = anchorDocX !== null ? anchorDocX - scrollX : null;
		const anchorY = anchorDocY !== null ? anchorDocY - scrollY : null;
		let startX: number;
		let startY: number;
		if (anchorX !== null && anchorY !== null) {
			const offsetX = mod(anchorX, cell);
			const offsetY = mod(anchorY, cell);
			startX = offsetX > 0 ? offsetX - cell : 0;
			startY = offsetY > 0 ? offsetY - cell : 0;
		} else {
			const cols = Math.max(1, Math.ceil(width / cell));
			const rows = Math.max(1, Math.ceil(height / cell));
			startX = (width - cols * cell) / 2;
			startY = (height - rows * cell) / 2;
		}
		const cols = Math.ceil((width - startX) / cell);
		const rows = Math.ceil((height - startY) / cell);
		const t = (now / 1000) * 1.1;
		const minusAlpha = light ? 0.42 : 0.55;

		for (let r = 0; r < rows; r += 1) {
			for (let c = 0; c < cols; c += 1) {
				const x = startX + c * cell;
				const y = startY + r * cell;
				const docCol = (x + scrollX) / cell;
				const docRow = (y + scrollY) / cell;
				const wave = Math.sin(docCol * 0.22 - t * 1.4 + Math.cos(docRow * 0.18 + t * 0.7));
				const pulse = Math.sin(docCol * 0.09 + docRow * 0.11 - t * 0.9);
				if (wave > 0.95 && pulse > 0.8) drawPlus(x, y, cell, live, ink);
				else drawMinus(x, y, cell, live, minusAlpha);
			}
		}
	}

	function frame(now: number): void {
		draw(now);
		raf = requestAnimationFrame(frame);
	}

	function startAnimation(): void {
		cancelAnimationFrame(raf);
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			draw(0);
			return;
		}
		raf = requestAnimationFrame(frame);
	}

	function onResize(): void {
		resize();
		startAnimation();
	}

	onMount(() => {
		systemLight = readFieldPalette().isLight;
		resize();
		startAnimation();
		const themeQuery = window.matchMedia('(prefers-color-scheme: light)');
		const onThemeChange = () => {
			systemLight = readFieldPalette().isLight;
			draw(performance.now());
		};
		themeQuery.addEventListener('change', onThemeChange);
		window.addEventListener('resize', onResize);
		const anchor = anchorSelector ? document.querySelector(anchorSelector) : null;
		const observer = new ResizeObserver(() => {
			measureAnchor();
			if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) draw(0);
		});
		if (anchor) observer.observe(anchor);
		document.fonts?.ready.then(() => {
			measureAnchor();
			if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) draw(0);
		});
		const onScroll = () => {
			if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) draw(0);
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			cancelAnimationFrame(raf);
			observer.disconnect();
			window.removeEventListener('resize', onResize);
			window.removeEventListener('scroll', onScroll);
		};
	});

	$effect(() => {
		void isLight;
		void systemLight;
		measureAnchor();
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) draw(0);
	});
</script>

<canvas class="field-grid-backdrop" bind:this={canvasEl} aria-hidden="true"></canvas>

<style>
	.field-grid-backdrop {
		position: fixed;
		inset: 0;
		z-index: 0;
		display: block;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>

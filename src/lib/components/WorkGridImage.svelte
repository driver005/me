<script lang="ts">
	import { onMount } from 'svelte';
	import { GRID_SIZE } from '$lib/design/grid';
	import { patternToGrid, type LifeImagePattern } from '$lib/pages/works/life';

	let {
		pattern,
		label,
		ratio = '16 / 10',
		mobileRatio = '4 / 3'
	}: {
		pattern: LifeImagePattern;
		label: string;
		ratio?: string;
		mobileRatio?: string;
	} = $props();

	let width = $state(0);
	let height = $state(0);
	let canvasEl: HTMLCanvasElement | undefined = $state();
	let themeTick = $state(0);

	function drawMinus(ctx: CanvasRenderingContext2D, cx: number, cy: number, live: string): void {
		const w = Math.max(6, GRID_SIZE * 0.34);
		const h = Math.max(1.8, GRID_SIZE * 0.075);
		ctx.globalAlpha = 0.55;
		ctx.fillStyle = live;
		ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
		ctx.globalAlpha = 1;
	}

	function drawPlus(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		live: string,
		ink: string
	): void {
		ctx.fillStyle = live;
		ctx.fillRect(x, y, GRID_SIZE + 0.5, GRID_SIZE + 0.5);
		ctx.fillStyle = ink;
		const arm = GRID_SIZE * 0.22;
		const thickness = Math.max(1.6, GRID_SIZE * 0.075);
		const cx = x + GRID_SIZE / 2;
		const cy = y + GRID_SIZE / 2;
		ctx.fillRect(cx - thickness / 2, cy - arm, thickness, arm * 2);
		ctx.fillRect(cx - arm, cy - thickness / 2, arm * 2, thickness);
	}

	$effect(() => {
		if (!canvasEl || !width || !height) return;
		void themeTick;
		const cell = GRID_SIZE;
		const canvas = canvasEl;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvas.width = Math.max(1, Math.round(width * dpr));
		canvas.height = Math.max(1, Math.round(height * dpr));
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		const style = getComputedStyle(canvas);
		const live = style.getPropertyValue('--field-live').trim() || '#ff3b30';
		const ink = style.getPropertyValue('--field-ink').trim() || '#050508';
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.fillStyle = ink;
		ctx.fillRect(0, 0, width, height);

		const cols = Math.max(6, Math.floor(width / cell));
		const rows = Math.max(4, Math.floor(height / cell));
		const offsetX = (width - cols * cell) / 2;
		const offsetY = (height - rows * cell) / 2;
		const innerCols = Math.max(1, cols - 2);
		const innerRows = Math.max(1, rows - 2);
		const grid = patternToGrid(pattern, innerCols, innerRows);

		// Project image mapped into field cells.
		for (let r = 0; r < innerRows; r += 1) {
			for (let c = 0; c < innerCols; c += 1) {
				const x = offsetX + (c + 1) * cell;
				const y = offsetY + (r + 1) * cell;
				if (grid.cells[r * innerCols + c]) drawPlus(ctx, x, y, live, ink);
				else drawMinus(ctx, x + cell / 2, y + cell / 2, live);
			}
		}

		// Plus-field border around the image.
		for (let c = 0; c < cols; c += 1) {
			drawPlus(ctx, offsetX + c * cell, offsetY, live, ink);
			drawPlus(ctx, offsetX + c * cell, offsetY + (rows - 1) * cell, live, ink);
		}
		for (let r = 1; r < rows - 1; r += 1) {
			drawPlus(ctx, offsetX, offsetY + r * cell, live, ink);
			drawPlus(ctx, offsetX + (cols - 1) * cell, offsetY + r * cell, live, ink);
		}
	});

	onMount(() => {
		const query = window.matchMedia('(prefers-color-scheme: light)');
		const onTheme = () => {
			themeTick += 1;
		};
		query.addEventListener('change', onTheme);
		return () => query.removeEventListener('change', onTheme);
	});
</script>

<div
	class="work-grid-image"
	style={`--ratio:${ratio};--ratio-mobile:${mobileRatio};--grid:${GRID_SIZE}px`}
	bind:clientWidth={width}
	bind:clientHeight={height}
	role="img"
	aria-label={label}
>
	<canvas bind:this={canvasEl} aria-hidden="true"></canvas>
</div>

<style>
	.work-grid-image {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		position: relative;
		display: block;
		width: 100%;
		aspect-ratio: var(--ratio);
		overflow: hidden;
		background: var(--field-ink, #050508);
	}

	canvas {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}

	@media (max-width: 760px) {
		.work-grid-image {
			aspect-ratio: var(--ratio-mobile);
		}
	}
</style>

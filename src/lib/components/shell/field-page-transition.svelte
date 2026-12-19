<script lang="ts">
	import { FIELD_CELL, getFieldGridLayout } from '$lib/design/field-grid';
	import { onNavigate } from '$app/navigation';
	import { tick } from 'svelte';
	import { readFieldPalette, type FieldPalette } from '$lib/design/field-theme';
	import { testFieldKeepCells } from '$lib/pages/home/test-field-art';

	const PAINT_DURATION = 720;
	const PAINT_HOLD = 140;
	const ERASE_DURATION = 760;
	const FADE_DURATION = 180;
	const REDUCED_MOTION =
		typeof window !== 'undefined' &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	let visible = $state(false);
	let leaving = $state(false);
	let overlayInk = $state('#050508');
	let palette: FieldPalette = readFieldPalette();

	let overlayEl: HTMLDivElement | undefined = $state();
	let canvasEl: HTMLCanvasElement | undefined = $state();
	let ctx: CanvasRenderingContext2D | null = null;
	let width = 0;
	let height = 0;
	let dpr = 1;
	let raf = 0;
	let runId = 0;

	function delay(ms: number): Promise<void> {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}

	function drawPlusCell(x: number, y: number, size: number, live: string, ink: string): void {
		if (!ctx) return;
		ctx.fillStyle = live;
		ctx.fillRect(x, y, size + 0.5, size + 0.5);
		if (size >= 2.6) {
			ctx.fillStyle = ink;
			const arm = size * 0.24;
			const thickness = Math.max(1, size * 0.1);
			const cx = x + size / 2;
			const cy = y + size / 2;
			ctx.fillRect(cx - thickness / 2, cy - arm, thickness, arm * 2);
			ctx.fillRect(cx - arm, cy - thickness / 2, arm * 2, thickness);
		}
	}

	function drawMinusCell(x: number, y: number, size: number, live: string): void {
		if (!ctx) return;
		const minusW = Math.max(5, size * 0.34);
		const minusH = Math.max(1.6, size * 0.072);
		ctx.fillStyle = live;
		ctx.fillRect(x + (size - minusW) / 2, y + (size - minusH) / 2, minusW, minusH);
	}

	function setupCanvas(): void {
		if (!canvasEl) return;
		const rect = canvasEl.getBoundingClientRect();
		width = Math.max(1, Math.round(rect.width));
		height = Math.max(1, Math.round(rect.height));
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvasEl.width = Math.round(width * dpr);
		canvasEl.height = Math.round(height * dpr);
		ctx = canvasEl.getContext('2d');
	}

	function render(sweep: number, mode: 'paint' | 'erase', keep?: Set<string>): void {
		if (!ctx || !width || !height) return;
		const { live, ink } = palette;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.globalAlpha = 1;
		ctx.fillStyle = ink;
		ctx.fillRect(0, 0, width, height);

		const cell = FIELD_CELL;
		const layout = getFieldGridLayout(width, height, cell);
		const cols = layout.cols;
		const rows = layout.rows;
		const front = sweep * (cols + 2) - 1;

		for (let c = 0; c < cols; c += 1) {
			const passed = Math.max(0, Math.min(1, front - c));
			const active = mode === 'paint' ? passed : 1 - passed;
			for (let r = 0; r < rows; r += 1) {
				const x = layout.offsetX + c * cell;
				const y = layout.offsetY + r * cell;
				if (mode === 'erase' && keep?.has(`${c},${r}`)) {
					ctx.globalAlpha = 1;
					drawPlusCell(x, y, cell, live, ink);
				} else if (active <= 0) {
					ctx.globalAlpha = 1;
					drawMinusCell(x, y, cell, live);
				} else if (active >= 1) {
					ctx.globalAlpha = 1;
					drawPlusCell(x, y, cell, live, ink);
				} else {
					ctx.globalAlpha = active;
					drawPlusCell(x, y, cell, live, ink);
					ctx.globalAlpha = 1 - active;
					drawMinusCell(x, y, cell, live);
					ctx.globalAlpha = 1;
				}
			}
		}
		ctx.globalAlpha = 1;
	}

	function animateSweep(
		duration: number,
		mode: 'paint' | 'erase',
		token: number,
		keep?: Set<string>
	): Promise<void> {
		return new Promise((resolve) => {
			const start = performance.now();
			const frame = (now: number) => {
				if (token !== runId) {
					raf = 0;
					resolve();
					return;
				}
				const t = Math.min(1, (now - start) / duration);
				render(t, mode, keep);
				if (t < 1) {
					raf = requestAnimationFrame(frame);
				} else {
					raf = 0;
					resolve();
				}
			};
			raf = requestAnimationFrame(frame);
		});
	}
	function worksKeepCells(w: number, h: number): Set<string> {
		const keep = new Set<string>();
		const page = document.querySelector<HTMLElement>('.works-page');
		if (!page) return keep;
		const pageCell = getComputedStyle(page).getPropertyValue('--cell').trim();
		if (pageCell !== `${FIELD_CELL}px`) return keep;
		const layout = getFieldGridLayout(w, h, FIELD_CELL);
		const spans = document.querySelectorAll<HTMLElement>(
			'.wf-name[data-pattern], .wf-index[data-pattern]'
		);
		spans.forEach((el) => {
			const rect = el.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return;
			const cols = Number(el.dataset.patternCols ?? 0);
			const rows = Number(el.dataset.patternRows ?? 0);
			const bits = el.dataset.pattern ?? '';
			if (!cols || !rows || bits.length < cols * rows) return;
			const originCol = Math.round((rect.left - layout.offsetX) / FIELD_CELL);
			const originRow = Math.round((rect.top - layout.offsetY) / FIELD_CELL);
			for (let r = 0; r < rows; r += 1) {
				for (let c = 0; c < cols; c += 1) {
					if (bits[r * cols + c] !== '1') continue;
					keep.add(`${originCol + c},${originRow + r}`);
				}
			}
		});
		return keep;
	}

	function keepCellsForNextPage(pathname: string, w: number, h: number): Set<string> {
		if (pathname === '/' || pathname === '/blog') return testFieldKeepCells(w, h);
		if (pathname === '/works' || pathname === '/works/') return worksKeepCells(w, h);
		return new Set<string>();
	}

	onNavigate((navigation) => {
		if (!navigation.to) return;
		const from = navigation.from?.url;
		const to = navigation.to.url;
		if (from && from.pathname === to.pathname && from.search === to.search) {
			return;
		}
		if (REDUCED_MOTION) return;

		const myRun = ++runId;
		return new Promise<void>((resolve) => {
			void (async () => {
				palette = readFieldPalette();
				overlayInk = palette.ink;
				leaving = false;
				visible = true;
				await tick();
				if (myRun !== runId || !canvasEl || !overlayEl) {
					resolve();
					return;
				}
				setupCanvas();
				// Stage 1: paint every field from inactive minus to active plus, left to right.
				render(0, 'paint');
				await animateSweep(PAINT_DURATION, 'paint', myRun);
				if (myRun !== runId) {
					resolve();
					return;
				}
				await delay(PAINT_HOLD);
				if (myRun !== runId) {
					resolve();
					return;
				}
				// Let the next page mount under the active cover, then erase to minus
				// while keeping the plus cells that the next page actually shows.
				resolve();
				await navigation.complete;
				if (myRun !== runId) return;
				await tick();
				await new Promise<void>((done) => requestAnimationFrame(() => done()));
				if (myRun !== runId) return;
				const keep = keepCellsForNextPage(to.pathname, width, height);
				await animateSweep(ERASE_DURATION, 'erase', myRun, keep);
				if (myRun !== runId) return;
				leaving = true;
				await delay(FADE_DURATION);
				if (myRun !== runId) return;
				visible = false;
				leaving = false;
			})();
		});
	});

	$effect(() => () => {
		if (raf) cancelAnimationFrame(raf);
	});
</script>

{#if visible}
	<div
		class="field-overlay"
		class:is-leaving={leaving}
		bind:this={overlayEl}
		style={`background:${overlayInk};`}
		aria-hidden="true"
	>
		<canvas bind:this={canvasEl}></canvas>
	</div>
{/if}

<style>
	.field-overlay {
		position: fixed;
		inset: 0;
		z-index: 250;
		overflow: hidden;
		opacity: 1;
		pointer-events: auto;
		transition: opacity 180ms ease;
	}

	.field-overlay.is-leaving {
		opacity: 0;
		pointer-events: none;
	}

	.field-overlay canvas {
		display: block;
		width: 100%;
		height: 100%;
	}

	@media (prefers-reduced-motion: reduce) {
		.field-overlay {
			transition-duration: 100ms;
		}
	}
</style>

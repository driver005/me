<script lang="ts">
	import { onMount } from 'svelte';
	import { MARK_GRID } from '$lib/marks/types';

	let {
		live,
		grid,
		ink,
		text,
		value,
		onchange,
		disabled = false
	}: {
		live: string;
		grid: string;
		ink: string;
		text: string;
		value: number[];
		onchange: (next: number[]) => void;
		disabled?: boolean;
	} = $props();

	let wrapEl: HTMLDivElement | undefined = $state();
	let canvasEl: HTMLCanvasElement | undefined = $state();
	let ctx: CanvasRenderingContext2D | null = null;
	let size = 0;
	let dpr = 1;
	let drawRaf = 0;
	let active = new Set<number>();
	let painting = false;
	let paintActive = true;
	let lastCell = -1;

	function scheduleDraw(): void {
		if (drawRaf) return;
		drawRaf = requestAnimationFrame(() => {
			drawRaf = 0;
			draw();
		});
	}

	function draw(): void {
		if (!ctx || !size) return;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, size, size);
		ctx.fillStyle = ink;
		ctx.fillRect(0, 0, size, size);

		const cell = size / MARK_GRID;
		const thickness = Math.max(1.4, cell * 0.075);
		for (let r = 0; r < MARK_GRID; r += 1) {
			for (let c = 0; c < MARK_GRID; c += 1) {
				const index = r * MARK_GRID + c;
				const x = c * cell;
				const y = r * cell;
				const cx = x + cell / 2;
				const cy = y + cell / 2;
				if (active.has(index)) {
					ctx.fillStyle = live;
					ctx.fillRect(x, y, cell + 0.5, cell + 0.5);
					const arm = cell * 0.24;
					ctx.fillStyle = ink;
					ctx.fillRect(cx - thickness / 2, cy - arm, thickness, arm * 2);
					ctx.fillRect(cx - arm, cy - thickness / 2, arm * 2, thickness);
				} else {
					const minusW = cell * 0.34;
					const minusH = Math.max(1.1, cell * 0.07);
					ctx.globalAlpha = 0.72;
					ctx.fillStyle = grid;
					ctx.fillRect(cx - minusW / 2, cy - minusH / 2, minusW, minusH);
					ctx.globalAlpha = 1;
				}
			}
		}

		// Grid edge in active color.
		ctx.strokeStyle = live;
		ctx.lineWidth = 1;
		ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
	}

	function resize(): void {
		if (!wrapEl || !canvasEl) return;
		const rect = wrapEl.getBoundingClientRect();
		const next = Math.max(1, Math.round(rect.width));
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		if (next !== size) size = next;
		canvasEl.width = Math.round(size * dpr);
		canvasEl.height = Math.round(size * dpr);
		draw();
	}

	function cellFromEvent(event: PointerEvent): number | null {
		if (!canvasEl) return null;
		const rect = canvasEl.getBoundingClientRect();
		if (!rect.width || !rect.height) return null;
		const px = (event.clientX - rect.left) / rect.width;
		const py = (event.clientY - rect.top) / rect.height;
		if (px < 0 || px >= 1 || py < 0 || py >= 1) return null;
		const c = Math.floor(px * MARK_GRID);
		const r = Math.floor(py * MARK_GRID);
		if (c < 0 || c >= MARK_GRID || r < 0 || r >= MARK_GRID) return null;
		return r * MARK_GRID + c;
	}

	function applyCell(index: number): void {
		const had = active.has(index);
		if (paintActive && !had) active.add(index);
		else if (!paintActive && had) active.delete(index);
		else return;
		scheduleDraw();
		onchange([...active].sort((a, b) => a - b));
	}

	function onPointerDown(event: PointerEvent): void {
		if (disabled || event.button > 0) return;
		event.preventDefault();
		const index = cellFromEvent(event);
		if (index === null || !canvasEl) return;
		canvasEl.setPointerCapture?.(event.pointerId);
		painting = true;
		lastCell = index;
		paintActive = !active.has(index);
		applyCell(index);
	}

	function onPointerMove(event: PointerEvent): void {
		if (!painting || disabled) return;
		const index = cellFromEvent(event);
		if (index === null || index === lastCell) return;
		lastCell = index;
		applyCell(index);
	}

	function stopPainting(event?: PointerEvent): void {
		if (event && canvasEl?.hasPointerCapture?.(event.pointerId)) {
			canvasEl.releasePointerCapture(event.pointerId);
		}
		painting = false;
		lastCell = -1;
	}

	$effect(() => {
		value;
		active = new Set(value);
		scheduleDraw();
	});

	$effect(() => {
		live;
		grid;
		ink;
		text;
		scheduleDraw();
	});

	onMount(() => {
		if (!canvasEl) return;
		ctx = canvasEl.getContext('2d');
		const observer = new ResizeObserver(resize);
		if (wrapEl) observer.observe(wrapEl);
		resize();
		return () => {
			observer.disconnect();
			if (drawRaf) cancelAnimationFrame(drawRaf);
		};
	});
</script>

<div class="mark-grid" bind:this={wrapEl} style={`--live:${live};--grid:${grid};--ink:${ink};--text:${text};`}>
	<canvas
		bind:this={canvasEl}
		class="mark-grid-canvas"
		class:is-disabled={disabled}
		aria-label="16 by 16 mark grid. Drag to add or erase plus cells."
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={stopPainting}
		onpointercancel={stopPainting}
		onlostpointercapture={stopPainting}
	></canvas>
</div>

<style>
	.mark-grid {
		position: relative;
		width: 100%;
		aspect-ratio: 1;
		background: var(--ink);
		user-select: none;
		-webkit-user-select: none;
	}

	.mark-grid-canvas {
		display: block;
		width: 100%;
		height: 100%;
		touch-action: none;
		cursor: crosshair;
	}

	.mark-grid-canvas.is-disabled {
		cursor: wait;
		opacity: 0.65;
	}
</style>

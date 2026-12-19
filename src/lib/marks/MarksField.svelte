<script lang="ts">
	import Button from '$lib/components/Button.svelte';
	import { onMount } from 'svelte';
	import {
		MARK_FIELD_CELL,
		MARK_GRID,
		MARK_WORLD_SIZE,
		type PublicMark
	} from '$lib/marks/types';

	let {
		marks,
		focusId = null,
		live,
		grid,
		ink,
		text
	}: {
		marks: PublicMark[];
		focusId?: number | null;
		live: string;
		grid: string;
		ink: string;
		text: string;
	} = $props();

	const MIN_SCALE = 0.25;
	const MAX_SCALE = 3.2;
	const WORLD_HALF = MARK_WORLD_SIZE / 2;
	const OUTER_HALF = WORLD_HALF + MARK_FIELD_CELL;

	let rootEl: HTMLDivElement | undefined = $state();
	let canvasEl: HTMLCanvasElement | undefined = $state();
	let ctx: CanvasRenderingContext2D | null = null;
	let width = 0;
	let height = 0;
	let dpr = 1;
	let drawRaf = 0;
	let camX = 0;
	let camY = 0;
	let scale = 0.9;
	let fitted = false;
	let selectedId = $state<number | null>(null);
	let lastFocusId: number | null = null;
	const selectedMark = $derived(marks.find((mark) => mark.id === selectedId) ?? null);

	const pointers = new Map<number, { x: number; y: number }>();
	let dragStart: { pointerId: number; x: number; y: number; camX: number; camY: number } | null =
		null;
	let pinchStart: {
		dist: number;
		midX: number;
		midY: number;
		camX: number;
		camY: number;
		scale: number;
	} | null = null;
	let gestureMoved = false;

	function clamp(value: number, min: number, max: number): number {
		return Math.max(min, Math.min(max, value));
	}

	function truncate(value: string, max: number): string {
		const flat = value.replace(/\s+/g, ' ').trim();
		return flat.length > max ? `${flat.slice(0, Math.max(1, max - 1))}…` : flat;
	}

	function mod(value: number, divisor: number): number {
		return ((value % divisor) + divisor) % divisor;
	}

	function scheduleDraw(): void {
		if (drawRaf) return;
		drawRaf = requestAnimationFrame(() => {
			drawRaf = 0;
			draw();
		});
	}

	function screenOf(mark: PublicMark): { x: number; y: number } {
		return {
			x: (mark.x - camX) * scale + width / 2,
			y: (mark.y - camY) * scale + height / 2
		};
	}

	function draw(): void {
		if (!ctx || !width || !height) return;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.fillStyle = ink;
		ctx.fillRect(0, 0, width, height);

		const step = MARK_FIELD_CELL * scale;
		const originX = width / 2 - camX * scale;
		const originY = height / 2 - camY * scale;
		const startX = originX - Math.ceil(originX / step) * step;
		const startY = originY - Math.ceil(originY / step) * step;

		// The endless minus field: every world cell is a small minus mark.
		if (step >= 4) {
			const minusW = Math.max(2.2, step * 0.34);
			const minusH = Math.max(1, step * 0.075);
			ctx.fillStyle = grid;
			ctx.globalAlpha = 0.66;
			for (let y = startY; y <= height + step; y += step) {
				const cy = y + step * 0.5;
				for (let x = startX; x <= width + step; x += step) {
					const cx = x + step * 0.5;
					ctx.fillRect(cx - minusW / 2, cy - minusH / 2, minusW, minusH);
				}
			}
			ctx.globalAlpha = 1;
		}

		const visible: Array<{
			mark: PublicMark;
			sx: number;
			sy: number;
			left: number;
			top: number;
			outerTop: number;
		}> = [];
		for (const mark of marks) {
			const { x: sx, y: sy } = screenOf(mark);
			const half = OUTER_HALF * scale;
			const nameRoom = 135 * scale;
			if (
				sx + half < -80 ||
				sx - half > width + 80 ||
				sy + half < -40 ||
				sy - half - nameRoom > height + 40
			) {
				continue;
			}
			const innerHalf = WORLD_HALF * scale;
			visible.push({
				mark,
				sx,
				sy,
				left: sx - innerHalf,
				top: sy - innerHalf,
				outerTop: sy - half
			});
		}

		// Signatures are painted straight onto the field cells, each inside a plus-field
		// frame built from the same grid cells (active color + ink plus cutouts).
		const cell = MARK_FIELD_CELL * scale;
		const thickness = Math.max(0.9, cell * 0.1);
		const arm = cell * 0.24;
		const drawPlusField = (x: number, y: number): void => {
			ctx!.fillStyle = live;
			ctx!.fillRect(x, y, cell + 0.5, cell + 0.5);
			if (cell >= 2.6) {
				ctx!.fillStyle = ink;
				const cx = x + cell / 2;
				const cy = y + cell / 2;
				ctx!.fillRect(cx - thickness / 2, cy - arm, thickness, arm * 2);
				ctx!.fillRect(cx - arm, cy - thickness / 2, arm * 2, thickness);
			}
		};
		for (const { mark, left, top } of visible) {
			// One-cell plus-field border around the 16 x 16 signature grid.
			for (let c = -1; c <= MARK_GRID; c += 1) {
				drawPlusField(left + c * cell, top - cell);
				drawPlusField(left + c * cell, top + MARK_GRID * cell);
			}
			for (let r = 0; r < MARK_GRID; r += 1) {
				drawPlusField(left - cell, top + r * cell);
				drawPlusField(left + MARK_GRID * cell, top + r * cell);
			}
			for (const index of mark.cells) {
				const c = index % MARK_GRID;
				const r = Math.floor(index / MARK_GRID);
				drawPlusField(left + c * cell, top + r * cell);
			}
		}

		// Outlined huge names above each signature.
		const normalFont = Math.max(12, 86 * scale);
		const normalLine = Math.max(1.3, 2.35 * scale);
		for (const { mark, sx, outerTop } of visible) {
			if (mark.id === selectedId) continue;
			ctx.font = `900 ${normalFont}px 'Cabinet Grotesk', 'Libre Franklin', sans-serif`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'alphabetic';
			ctx.lineJoin = 'round';
			ctx.strokeStyle = text;
			ctx.globalAlpha = 0.9;
			ctx.lineWidth = normalLine;
			ctx.strokeText(truncate(mark.name, 24), sx, outerTop - 18 * scale);
			ctx.globalAlpha = 1;
		}
		const selectedVisible = visible.find((item) => item.mark.id === selectedId);
		if (selectedVisible) {
			const { mark, sx, outerTop } = selectedVisible;
			ctx.font = `900 ${Math.max(12, 86 * scale)}px 'Cabinet Grotesk', 'Libre Franklin', sans-serif`;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'alphabetic';
			ctx.lineJoin = 'round';
			ctx.strokeStyle = live;
			ctx.globalAlpha = 1;
			ctx.lineWidth = Math.max(1.5, 2.7 * scale);
			ctx.strokeText(truncate(mark.name, 24), sx, outerTop - 18 * scale);
		}
	}

	function fitAll(): void {
		if (!marks.length) {
			camX = 0;
			camY = 0;
			scale = 0.9;
			return;
		}
		let minX = Number.POSITIVE_INFINITY;
		let maxX = Number.NEGATIVE_INFINITY;
		let minY = Number.POSITIVE_INFINITY;
		let maxY = Number.NEGATIVE_INFINITY;
		for (const mark of marks) {
			minX = Math.min(minX, mark.x - OUTER_HALF - 70);
			maxX = Math.max(maxX, mark.x + OUTER_HALF + 70);
			minY = Math.min(minY, mark.y - OUTER_HALF - 150);
			maxY = Math.max(maxY, mark.y + OUTER_HALF + 40);
		}
		const availW = Math.max(220, width - 70);
		const availH = Math.max(220, height - 110);
		const fit = Math.min(
			availW / Math.max(1, maxX - minX),
			availH / Math.max(1, maxY - minY)
		);
		scale = clamp(fit, MIN_SCALE, 1.02);
		camX = (minX + maxX) / 2;
		camY = (minY + maxY) / 2;
	}

	function focusMark(mark: PublicMark): void {
		const outerSize = MARK_WORLD_SIZE + MARK_FIELD_CELL * 2;
		const fit = Math.min(
			width / (outerSize * 1.34),
			height / (outerSize * 1.38)
		);
		scale = clamp(fit, 0.5, 1.06);
		camX = mark.x;
		camY = mark.y - 78;
	}

	function focusLatest(list: PublicMark[]): void {
		if (!list.length) {
			camX = 0;
			camY = 0;
			scale = 0.9;
			return;
		}
		focusMark(list[list.length - 1]);
	}

	function zoomAt(px: number, py: number, factor: number): void {
		const beforeScale = scale;
		const nextScale = clamp(scale * factor, MIN_SCALE, MAX_SCALE);
		if (nextScale === beforeScale) return;
		const worldX = camX + (px - width / 2) / beforeScale;
		const worldY = camY + (py - height / 2) / beforeScale;
		scale = nextScale;
		camX = worldX - (px - width / 2) / nextScale;
		camY = worldY - (py - height / 2) / nextScale;
		scheduleDraw();
	}

	function localPoint(event: PointerEvent | WheelEvent): { x: number; y: number } {
		const rect = canvasEl?.getBoundingClientRect();
		return {
			x: event.clientX - (rect?.left ?? 0),
			y: event.clientY - (rect?.top ?? 0)
		};
	}

	function selectAt(px: number, py: number): void {
		const half = OUTER_HALF * scale;
		let hit: PublicMark | null = null;
		for (let i = marks.length - 1; i >= 0; i -= 1) {
			const mark = marks[i];
			const { x: sx, y: sy } = screenOf(mark);
			if (
				px >= sx - half &&
				px <= sx + half &&
				py >= sy - half - 112 * scale &&
				py <= sy + half
			) {
				hit = mark;
				break;
			}
		}
		selectedId = hit?.id ?? null;
		scheduleDraw();
	}

	function onPointerDown(event: PointerEvent): void {
		if (!canvasEl || event.button > 0) return;
		event.preventDefault();
		canvasEl.setPointerCapture?.(event.pointerId);
		const point = localPoint(event);
		pointers.set(event.pointerId, point);
		if (pointers.size === 1) {
			gestureMoved = false;
			pinchStart = null;
			dragStart = { pointerId: event.pointerId, x: point.x, y: point.y, camX, camY };
		} else if (pointers.size === 2) {
			const [a, b] = Array.from(pointers.values());
			gestureMoved = true;
			pinchStart = {
				dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
				midX: (a.x + b.x) / 2,
				midY: (a.y + b.y) / 2,
				camX,
				camY,
				scale
			};
			dragStart = null;
		}
	}

	function onPointerMove(event: PointerEvent): void {
		if (!pointers.has(event.pointerId)) return;
		const point = localPoint(event);
		pointers.set(event.pointerId, point);

		if (pointers.size >= 2 && pinchStart) {
			const [a, b] = Array.from(pointers.values());
			const midX = (a.x + b.x) / 2;
			const midY = (a.y + b.y) / 2;
			const dist = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
			const nextScale = clamp(
				pinchStart.scale * (dist / pinchStart.dist),
				MIN_SCALE,
				MAX_SCALE
			);
			const worldX = pinchStart.camX + (pinchStart.midX - width / 2) / pinchStart.scale;
			const worldY = pinchStart.camY + (pinchStart.midY - height / 2) / pinchStart.scale;
			scale = nextScale;
			camX = worldX - (midX - width / 2) / nextScale;
			camY = worldY - (midY - height / 2) / nextScale;
			gestureMoved = true;
			scheduleDraw();
			return;
		}

		if (dragStart && dragStart.pointerId === event.pointerId) {
			const dx = point.x - dragStart.x;
			const dy = point.y - dragStart.y;
			if (Math.abs(dx) + Math.abs(dy) > 4) gestureMoved = true;
			camX = dragStart.camX - dx / scale;
			camY = dragStart.camY - dy / scale;
			scheduleDraw();
		}
	}

	function onPointerUp(event: PointerEvent): void {
		if (!pointers.has(event.pointerId)) return;
		const point = localPoint(event);
		const wasDrag = dragStart?.pointerId === event.pointerId;
		pointers.delete(event.pointerId);
		if (canvasEl?.hasPointerCapture?.(event.pointerId)) {
			canvasEl.releasePointerCapture(event.pointerId);
		}
		if (pointers.size === 0) {
			if (wasDrag && !gestureMoved) selectAt(point.x, point.y);
			dragStart = null;
			pinchStart = null;
			return;
		}
		if (pointers.size === 1) {
			const [id, remaining] = Array.from(pointers.entries())[0];
			dragStart = { pointerId: id, x: remaining.x, y: remaining.y, camX, camY };
			pinchStart = null;
		}
	}

	function onWheel(event: WheelEvent): void {
		event.preventDefault();
		const point = localPoint(event);
		zoomAt(point.x, point.y, Math.exp(-event.deltaY * 0.0014));
	}

	function resetView(): void {
		if (marks.length) {
			fitted = true;
			fitAll();
		} else {
			camX = 0;
			camY = 0;
			scale = 0.9;
		}
		selectedId = null;
		scheduleDraw();
	}

	function zoomCenter(factor: number): void {
		zoomAt(width / 2, height / 2, factor);
	}

	function resize(): void {
		if (!rootEl || !canvasEl) return;
		const rect = rootEl.getBoundingClientRect();
		width = Math.max(1, Math.round(rect.width));
		height = Math.max(1, Math.round(rect.height));
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvasEl.width = Math.round(width * dpr);
		canvasEl.height = Math.round(height * dpr);
		if (!fitted && !focusId && marks.length) {
			fitted = true;
			focusLatest(marks);
		}
		draw();
	}

	$effect(() => {
		marks;
		selectedId;
		live;
		grid;
		ink;
		text;
		focusId;
		scheduleDraw();
	});

	$effect(() => {
		const list = marks;
		if (!fitted && !focusId && list.length && width > 0) {
			fitted = true;
			focusLatest(list);
			scheduleDraw();
		}
	});

	$effect(() => {
		const id = focusId;
		if (!id || id === lastFocusId) return;
		const mark = marks.find((item) => item.id === id);
		if (!mark) return;
		lastFocusId = id;
		selectedId = id;
		fitted = true;
		focusMark(mark);
		scheduleDraw();
	});

	onMount(() => {
		if (!canvasEl) return;
		ctx = canvasEl.getContext('2d');
		const observer = new ResizeObserver(resize);
		if (rootEl) observer.observe(rootEl);
		canvasEl.addEventListener('wheel', onWheel, { passive: false });
		resize();
		return () => {
			observer.disconnect();
			canvasEl?.removeEventListener('wheel', onWheel);
			if (drawRaf) cancelAnimationFrame(drawRaf);
		};
	});
</script>

<div
	class="marks-field"
	class:has-marks={marks.length > 0}
	bind:this={rootEl}
	style={`--live:${live};--grid:${grid};--ink:${ink};--text:${text};`}
>
	<canvas
		bind:this={canvasEl}
		class="field-canvas"
		aria-label="Infinite plus and minus field with visitor signatures. Drag to move forever, scroll or pinch to zoom, click a signature for details."
		onpointerdown={onPointerDown}
		onpointermove={onPointerMove}
		onpointerup={onPointerUp}
		onpointercancel={onPointerUp}
	></canvas>

	{#if !marks.length}
		<div class="field-empty" aria-hidden="true">(The field is empty — be the first mark)</div>
	{/if}

	<div class="field-hint" aria-hidden="true">
		Drag to move forever · scroll / pinch to zoom · click a signature
	</div>

	<div class="field-controls" aria-label="Canvas controls">
		<Button size="sm" variant="ghost" label="−" aria-label="Zoom out" onclick={() => zoomCenter(0.8)} />
		<Button size="sm" variant="ghost" label="+" aria-label="Zoom in" onclick={() => zoomCenter(1.25)} />
		<Button size="sm" variant="outline" label="Fit" onclick={resetView} />
	</div>

	{#if selectedMark}
		<aside class="field-detail" aria-live="polite">
			<div class="field-detail-close">
				<Button
					size="sm"
					variant="ghost"
					label="×"
					aria-label="Close signature details"
					onclick={() => {
						selectedId = null;
						scheduleDraw();
					}}
				/>
			</div>
			<span class="field-detail-id">Mark #{selectedMark.id}</span>
			<strong>{selectedMark.name}</strong>
			{#if selectedMark.note}<p>{selectedMark.note}</p>{/if}
			<small>
				{new Date(selectedMark.createdAt).toLocaleDateString('en-GB', {
					day: '2-digit',
					month: 'short',
					year: 'numeric'
				})} · {selectedMark.cells.length} cells
			</small>
		</aside>
	{/if}
</div>

<style>
	.marks-field {
		position: fixed;
		inset: 0;
		z-index: 0;
		overflow: hidden;
		background: var(--ink);
		user-select: none;
		-webkit-user-select: none;
	}

	.field-canvas {
		display: block;
		width: 100%;
		height: 100%;
		touch-action: none;
		cursor: grab;
	}

	.field-canvas:active {
		cursor: grabbing;
	}

	.field-empty {
		position: absolute;
		left: 50%;
		top: 50%;
		transform: translate(-50%, -50%);
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--live);
		pointer-events: none;
		white-space: nowrap;
	}

	.field-hint {
		position: absolute;
		left: 50%;
		bottom: 18px;
		transform: translateX(-50%);
		padding: 6px 10px;
		background: color-mix(in srgb, var(--ink) 78%, transparent);
		border: 1px solid color-mix(in srgb, var(--live) 30%, transparent);
		font-size: 8.5px;
		font-weight: 600;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--text) 62%, transparent);
		pointer-events: none;
		white-space: nowrap;
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
	}

	.field-controls {
		position: absolute;
		right: 16px;
		bottom: 16px;
		z-index: 4;
		display: flex;
		align-items: center;
		gap: 5px;
	}

	.field-controls button {
		min-width: 32px;
		min-height: 30px;
		padding: 4px 8px;
		border: 1px solid color-mix(in srgb, var(--live) 65%, transparent);
		border-radius: 0;
		background: color-mix(in srgb, var(--ink) 82%, transparent);
		color: var(--live);
		font-family: inherit;
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		cursor: pointer;
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
	}

	.field-controls button.is-wide {
		min-width: 62px;
	}

	.field-controls button:hover,
	.field-controls button:focus-visible {
		background: var(--live);
		color: var(--ink);
		outline: none;
	}

	.field-detail {
		position: absolute;
		left: 16px;
		bottom: 16px;
		z-index: 4;
		display: flex;
		flex-direction: column;
		gap: 4px;
		max-width: min(320px, calc(100% - 220px));
		padding: 12px 34px 12px 14px;
		border: 1px solid var(--live);
		background: color-mix(in srgb, var(--ink) 92%, transparent);
		color: var(--text);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
	}

	.field-detail-id {
		font-size: 8.5px;
		font-weight: 600;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--live);
	}

	.field-detail strong {
		font-family: 'Cabinet Grotesk', 'Libre Franklin', sans-serif;
		font-size: 24px;
		font-weight: 900;
		line-height: 0.95;
		letter-spacing: -0.03em;
	}

	.field-detail p {
		margin: 2px 0;
		font-size: 11px;
		line-height: 1.4;
		opacity: 0.82;
	}

	.field-detail small {
		font-size: 8.5px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--grid);
	}

	.field-detail-close {
		position: absolute;
		top: 6px;
		right: 6px;
		width: 22px;
		height: 22px;
		padding: 0;
		border: 1px solid color-mix(in srgb, var(--live) 55%, transparent);
		border-radius: 0;
		background: transparent;
		color: var(--live);
		font-family: inherit;
		font-size: 13px;
		line-height: 1;
		cursor: pointer;
	}

	.field-detail-close:hover,
	.field-detail-close:focus-visible {
		background: var(--live);
		color: var(--ink);
		outline: none;
	}

	@media (max-width: 760px) {
		.field-hint {
			display: none;
		}

		.field-controls {
			right: 10px;
			bottom: 12px;
		}

		.field-detail {
			left: 10px;
			bottom: 52px;
			max-width: calc(100% - 20px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.field-controls button {
			transition: none;
		}
	}
</style>

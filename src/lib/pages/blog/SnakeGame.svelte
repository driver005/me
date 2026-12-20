<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { GRID_SIZE } from '$lib/design/grid';
	import Button from '$lib/components/Button.svelte';
	import FieldFrame from '$lib/components/FieldFrame.svelte';
	import Text from '$lib/components/Text.svelte';

	const COLS = 10;
	const ROWS = 12;
	const CELL = GRID_SIZE;
	const WIDTH = COLS * CELL;
	const HEIGHT = ROWS * CELL;
	type Point = { x: number; y: number };

	let canvasEl: HTMLCanvasElement | undefined = $state();
	let status = $state<'idle' | 'running' | 'paused' | 'over'>('idle');
	let score = $state(0);
	let best = $state(0);
	let snake: Point[] = [];
	let dir: Point = { x: 1, y: 0 };
	let queued: Point[] = [];
	let food: Point = { x: 7, y: 4 };
	let timer: ReturnType<typeof setTimeout> | undefined;
	let themeQuery: MediaQueryList | undefined;

	function colors() {
		const style = getComputedStyle(document.documentElement);
		return {
			bg: style.getPropertyValue('--site-bg').trim() || '#050508',
			ink: style.getPropertyValue('--site-ink').trim() || '#050508',
			live: style.getPropertyValue('--site-live').trim() || '#ff3b30'
		};
	}

	function plusCell(ctx: CanvasRenderingContext2D, x: number, y: number, live: string, ink: string): void {
		ctx.fillStyle = live;
		ctx.fillRect(x, y, CELL + 0.5, CELL + 0.5);
		ctx.fillStyle = ink;
		ctx.fillRect(x + CELL / 2 - 1, y + CELL * 0.22, 2, CELL * 0.56);
		ctx.fillRect(x + CELL * 0.22, y + CELL / 2 - 1, CELL * 0.56, 2);
	}

	function draw(): void {
		if (!canvasEl) return;
		const ctx = canvasEl.getContext('2d');
		if (!ctx) return;
		const { bg, ink, live } = colors();
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, WIDTH, HEIGHT);
		ctx.globalAlpha = 0.55;
		ctx.fillStyle = live;
		for (let r = 0; r < ROWS; r += 1) {
			for (let c = 0; c < COLS; c += 1) {
				ctx.fillRect(c * CELL + CELL / 2 - 4, r * CELL + CELL / 2 - 1, 8, 2);
			}
		}
		ctx.globalAlpha = 1;
		for (const part of snake) plusCell(ctx, part.x * CELL, part.y * CELL, live, ink);
		const fx = food.x * CELL + CELL / 2;
		const fy = food.y * CELL + CELL / 2;
		ctx.strokeStyle = live;
		ctx.lineWidth = 2.5;
		ctx.beginPath();
		ctx.arc(fx, fy, CELL * 0.3, 0, Math.PI * 2);
		ctx.stroke();
		ctx.fillStyle = live;
		ctx.fillRect(fx - 2, fy - 2, 4, 4);
	}

	function spawnFood(): void {
		const free: Point[] = [];
		for (let y = 0; y < ROWS; y += 1) {
			for (let x = 0; x < COLS; x += 1) {
				if (!snake.some((p) => p.x === x && p.y === y)) free.push({ x, y });
			}
		}
		if (free.length) food = free[Math.floor(Math.random() * free.length)]!;
	}

	function resetState(): void {
		snake = [
			{ x: 4, y: 6 },
			{ x: 3, y: 6 },
			{ x: 2, y: 6 }
		];
		dir = { x: 1, y: 0 };
		queued = [];
		score = 0;
		spawnFood();
		draw();
	}

	function stopTimer(): void {
		if (timer) clearTimeout(timer);
		timer = undefined;
	}

	function tick(): void {
		if (status !== 'running') return;
		const nextDir = queued.shift();
		if (nextDir) dir = nextDir;
		const head = snake[0]!;
		const next = { x: head.x + dir.x, y: head.y + dir.y };
		const hitWall = next.x < 0 || next.y < 0 || next.x >= COLS || next.y >= ROWS;
		const hitSelf = snake.some((p, i) => i < snake.length - 1 && p.x === next.x && p.y === next.y);
		if (hitWall || hitSelf) {
			status = 'over';
			stopTimer();
			draw();
			return;
		}
		const ate = next.x === food.x && next.y === food.y;
		snake = [next, ...(ate ? snake : snake.slice(0, -1))];
		if (ate) {
			score += 1;
			if (score > best) {
				best = score;
				try {
					localStorage.setItem('field-snake-best', String(best));
				} catch {
					/* ignore */
				}
			}
			spawnFood();
		}
		draw();
		timer = setTimeout(tick, Math.max(75, 155 - score * 4));
	}

	function start(): void {
		stopTimer();
		resetState();
		status = 'running';
		timer = setTimeout(tick, 155);
	}

	function pause(): void {
		if (status === 'running') {
			status = 'paused';
			stopTimer();
		} else if (status === 'paused') {
			status = 'running';
			timer = setTimeout(tick, 155);
		}
	}

	function turn(x: number, y: number): void {
		if (status !== 'running') return;
		const last = queued.length ? queued[queued.length - 1]! : dir;
		if (last.x === -x && last.y === -y) return;
		if (last.x === x && last.y === y) return;
		if (queued.length < 2) queued.push({ x, y });
	}

	function onKeydown(event: KeyboardEvent): void {
		const key = event.key.toLowerCase();
		const map: Record<string, [number, number]> = {
			arrowup: [0, -1],
			w: [0, -1],
			arrowdown: [0, 1],
			s: [0, 1],
			arrowleft: [-1, 0],
			a: [-1, 0],
			arrowright: [1, 0],
			d: [1, 0]
		};
		const vector = map[key];
		if (!vector) return;
		if (status === 'running') event.preventDefault();
		turn(vector[0], vector[1]);
	}

	function onThemeChange(): void {
		draw();
	}

	onMount(() => {
		try {
			best = Number(localStorage.getItem('field-snake-best') ?? 0) || 0;
		} catch {
			best = 0;
		}
		resetState();
		themeQuery = window.matchMedia('(prefers-color-scheme: light)');
		themeQuery.addEventListener('change', onThemeChange);
	});

	onDestroy(() => {
		stopTimer();
		themeQuery?.removeEventListener('change', onThemeChange);
	});
</script>

<div class="ui-snake-frame" style={`--grid:${GRID_SIZE}px`}>
	<FieldFrame>
		<section
			class="ui-snake"
			aria-label="Snake mini game"
			tabindex="-1"
			onkeydown={onKeydown}
		>
			<div class="ui-snake__head">
		<Text variant="meta" tone="red">Snake</Text>
		<Text variant="meta" tone="muted">Score {score} · Best {best}</Text>
	</div>
	<canvas
		class="ui-snake__canvas"
		bind:this={canvasEl}
		width={WIDTH}
		height={HEIGHT}
		aria-label={`Snake board, score ${score}, ${status}`}
	></canvas>
	<div class="ui-snake__foot">
		<Text variant="caption" tone="muted" role="status" aria-live="polite">
			{status === 'idle' ? 'Press Start.' : status === 'over' ? 'Game over.' : status === 'paused' ? 'Paused.' : 'Arrows / WASD.'}
		</Text>
		<div class="ui-snake__actions">
			{#if status === 'idle' || status === 'over'}
				<Button label="Start" size="sm" variant="solid" onclick={start} />
			{:else}
				<Button label={status === 'paused' ? 'Resume' : 'Pause'} size="sm" variant="ghost" onclick={pause} />
				<Button label="Reset" size="sm" variant="outline" onclick={() => { stopTimer(); status = 'idle'; resetState(); }} />
			{/if}
		</div>
	</div>
	<div class="ui-snake__pad" aria-label="Direction controls">
		<button type="button" class="is-up" aria-label="Up" onclick={() => turn(0, -1)}>↑</button>
		<button type="button" class="is-left" aria-label="Left" onclick={() => turn(-1, 0)}>←</button>
		<button type="button" class="is-down" aria-label="Down" onclick={() => turn(0, 1)}>↓</button>
		<button type="button" class="is-right" aria-label="Right" onclick={() => turn(1, 0)}>→</button>
	</div>
		</section>
	</FieldFrame>
</div>

<style>
	.ui-snake-frame {
		width: 100%;
		margin: calc(var(--grid) * 2) 0;
	}

	.ui-snake {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		width: 100%;
		max-width: 100%;
		margin: 0;
		padding: var(--grid);
		box-sizing: border-box;
		background: var(--site-surface, #08080c);
		outline: none;
	}

	.ui-snake__head,
	.ui-snake__foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 12px 18px;
		min-height: var(--grid);
	}

	.ui-snake__canvas {
		display: block;
		width: 100%;
		max-width: calc(var(--grid) * 10);
		height: auto;
		margin: 0 auto;
		image-rendering: pixelated;
	}

	.ui-snake__actions {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 12px;
	}

	.ui-snake__pad {
		display: grid;
		grid-template-columns: repeat(3, var(--grid));
		grid-template-rows: repeat(2, var(--grid));
		justify-content: center;
		gap: 0;
	}

	.ui-snake__pad button {
		display: flex;
		align-items: center;
		justify-content: center;
		width: var(--grid);
		height: var(--grid);
		padding: 0;
		border: 0;
		border-radius: 0;
		background: var(--site-ink, #050508);
		color: var(--site-live, #ff3b30);
		font-size: 13px;
		line-height: 1;
		cursor: pointer;
	}

	.ui-snake__pad button:hover,
	.ui-snake__pad button:focus-visible {
		background: var(--site-live, #ff3b30);
		color: var(--site-ink, #050508);
		outline: none;
	}

	.ui-snake__pad .is-up {
		grid-column: 2;
		grid-row: 1;
	}

	.ui-snake__pad .is-left {
		grid-column: 1;
		grid-row: 2;
	}

	.ui-snake__pad .is-down {
		grid-column: 2;
		grid-row: 2;
	}

	.ui-snake__pad .is-right {
		grid-column: 3;
		grid-row: 2;
	}
</style>

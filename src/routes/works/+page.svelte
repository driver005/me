<script lang="ts">
	import { onMount } from 'svelte';
	import Link from '$lib/components/Link.svelte';
	import PageBar from '$lib/components/PageBar.svelte';
	import Text from '$lib/components/Text.svelte';
	import WorkCard from '$lib/components/WorkCard.svelte';
	import { GRID_SIZE } from '$lib/design/grid';
	import { LEGAL_LINKS } from '$lib/pages/legal/data';
	import { works, WORK_CARD_NOTES, WORK_NAMES, workDisplayName } from '$lib/pages/works/data';
	import { CHAR_HEIGHT, CHAR_WIDTH, CHAR_GAP, textToPattern } from '$lib/design/char-grid';
	import { FIELD_CELL, getFieldGridLayout } from '$lib/design/field-grid';
	import { findOptimalPath, type GridPoint } from '$lib/pages/works/snake-path';

	const RED = '#ff3b30';
	const BLUE = '#2f5bff';
	const DARK_BG = '#050508';
	const LIGHT_BG = '#f7f5ee';

	interface FieldPattern {
		cols: number;
		rows: number;
		data: Uint8Array;
	}

	const HOME_FIELD_NAME = '..(back)';

	const workRows = WORK_NAMES.map((name, index) => {
		const isHomeField = name === HOME_FIELD_NAME;
		const slug = isHomeField ? 'back' : name.toLowerCase();
		const meta = isHomeField ? undefined : works.find((work) => work.title === slug);
		return {
			name,
			index,
			slug,
			href: isHomeField ? '/' : `/works/${slug}`,
			category: meta?.category ?? '',
			year: meta?.year ?? ''
		};
	});

	let isLight = $state(false);
	let hoveredIndex = $state<number | null>(null);
	let namePatterns = $state<Record<string, FieldPattern[]>>({});
	let indexPatterns = $state<Record<string, FieldPattern>>({});
	let cellSize = $state(FIELD_CELL);
	let gapCols = 3;
	let gridOffsetX = 0;
	let gridOffsetY = 0;

	const palette = $derived.by(() => {
		const live = isLight ? BLUE : RED;
		return {
			live,
			grid: live,
			ink: isLight ? LIGHT_BG : DARK_BG,
			text: isLight ? '#050508' : '#f7f5ee',
			snake: isLight ? '#12a150' : '#4ade80',
			food: isLight ? RED : '#c084fc'
		};
	});

	$effect(() => {
		if (typeof document === 'undefined') return;
		const root = document.documentElement;
		root.style.setProperty('--work-chrome-live', palette.live);
		root.style.setProperty('--work-chrome-ink', palette.ink);
		root.style.setProperty('--work-chrome-text', palette.text);
		return () => {
			root.style.removeProperty('--work-chrome-live');
			root.style.removeProperty('--work-chrome-ink');
			root.style.removeProperty('--work-chrome-text');
		};
	});

	let canvasEl: HTMLCanvasElement | undefined = $state();
	let pageEl: HTMLDivElement | undefined = $state();
	let ctx: CanvasRenderingContext2D | null = null;
	let width = 0;
	let height = 0;
	let dpr = 1;
	let raf = 0;
	let lastFrame = 0;
	let activeHover: number | null = null;
	let activeNameEl: HTMLElement | null = null;
	let fadeNameEl: HTMLElement | null = null;
	let underlineProgress = 0;
	let snake: GridPoint[] = [];
	let apple: GridPoint = { x: 0, y: 0 };
	let snakePath: GridPoint[] = [];
	let snakePathIndex = 1;
	let snakeAccumulator = 0;
	let gridCols = 0;
	let gridRows = 0;
	let canHover = false;
	let reducedMotion = false;
	let animateFx = false;

	function splitNameLines(word: string, maxLineCols: number): FieldPattern[] {
		const full = textToPattern(word);
		if (full.cols <= maxLineCols) return [full];
		const chars = [...word];
		const maxChars = Math.max(1, Math.floor((maxLineCols + 1) / (CHAR_WIDTH + CHAR_GAP)));
		const lineCount = Math.ceil(chars.length / maxChars);
		const lines: FieldPattern[] = [];
		let cursor = 0;
		for (let i = 0; i < lineCount; i += 1) {
			const linesLeft = lineCount - i;
			const charsLeft = chars.length - cursor;
			const take = Math.ceil(charsLeft / linesLeft);
			const chunk = chars.slice(cursor, cursor + take).join('');
			if (chunk.length) lines.push(textToPattern(chunk));
			cursor += take;
		}
		return lines;
	}

	function buildAllPatterns(): void {
		const names: Record<string, FieldPattern[]> = {};
		const indexes: Record<string, FieldPattern> = {};
		const width = window.innerWidth;
		let maxLineCols = Infinity;

		if (width > 860) {
			// Desktop: one uniform 24px field grid across the site.
			cellSize = FIELD_CELL;
			gapCols = 1;
			const gridCols = Math.floor(width / cellSize);
			// Index is always 9 columns ("01."). Keep it flush left so names fit on one line.
			maxLineCols = Math.max(5, gridCols - 9 - gapCols);
		} else {
			gapCols = 1;
			let maxCols = 20;
			for (const row of workRows) {
				const indexCols = textToPattern(`${String(row.index + 1).padStart(2, '0')}.`).cols;
				const nameCols = textToPattern(row.name).cols;
				maxCols = Math.max(maxCols, indexCols + gapCols + nameCols);
			}
			const available = Math.max(120, width - 24);
			cellSize = Math.max(4, Math.min(12, Math.floor(available / Math.max(1, maxCols))));
		}

		workRows.forEach((row) => {
			indexes[row.name] = textToPattern(`${String(row.index + 1).padStart(2, '0')}.`);
			const full = textToPattern(row.name);
			names[row.name] = width > 860 ? splitNameLines(row.name, maxLineCols) : [full];
		});
		namePatterns = names;
		indexPatterns = indexes;
	}

	function indexWidth(title: string): string {
		return `${(indexPatterns[title]?.cols ?? 9) * cellSize}px`;
	}

	function patternHeight(): string {
		return `${CHAR_HEIGHT * cellSize}px`;
	}

	function pointKey(point: GridPoint): string {
		return `${point.x},${point.y}`;
	}

	function spawnApple(): void {
		const occupied = new Set(snake.map(pointKey));
		let next: GridPoint = {
			x: Math.floor(Math.random() * Math.max(1, gridCols)),
			y: Math.floor(Math.random() * Math.max(1, gridRows))
		};
		for (let attempt = 0; attempt < 120; attempt += 1) {
			const x = 1 + Math.floor(Math.random() * Math.max(1, gridCols - 2));
			const y = 1 + Math.floor(Math.random() * Math.max(1, gridRows - 2));
			const candidate = { x, y };
			if (occupied.has(pointKey(candidate))) continue;
			if (Math.hypot(x - snake[0]!.x, y - snake[0]!.y) < 4) continue;
			next = candidate;
			break;
		}
		apple = next;
	}

	function planSnakePath(): void {
		if (!snake.length || gridCols < 2 || gridRows < 2) {
			snakePath = [];
			return;
		}
		const head = snake[0]!;
		const body = new Set(snake.slice(1).map(pointKey));
		let path = findOptimalPath(head, apple, body, gridCols, gridRows);
		if (!path.length) {
			path = findOptimalPath(head, apple, new Set(), gridCols, gridRows);
		}
		snakePath = path;
		snakePathIndex = 1;
	}

	function initSnake(): void {
		if (!canHover || gridCols < 8 || gridRows < 8) {
			snake = [];
			snakePath = [];
			return;
		}
		const startX = Math.floor(gridCols * 0.62);
		const startY = Math.floor(gridRows * 0.5);
		snake = [
			{ x: startX, y: startY },
			{ x: startX - 1, y: startY },
			{ x: startX - 2, y: startY },
			{ x: startX - 3, y: startY }
		];
		snakeAccumulator = 0;
		spawnApple();
		planSnakePath();
	}

	function stepSnake(): void {
		if (!snake.length) return;
		if (!snakePath.length || snakePathIndex >= snakePath.length) {
			planSnakePath();
			if (!snakePath.length || snakePathIndex >= snakePath.length) {
				spawnApple();
				planSnakePath();
				if (!snakePath.length || snakePathIndex >= snakePath.length) return;
			}
		}
		const next = snakePath[snakePathIndex]!;
		snakePathIndex += 1;
		const ate = next.x === apple.x && next.y === apple.y;
		snake.unshift({ x: next.x, y: next.y });
		if (ate) {
			if (snake.length > 9) snake.pop();
			spawnApple();
			planSnakePath();
		} else {
			snake.pop();
		}
	}

	function drawPlusCell(
		context: CanvasRenderingContext2D,
		x: number,
		y: number,
		size: number,
		live: string,
		ink: string
	): void {
		context.fillStyle = live;
		context.fillRect(x, y, size + 0.5, size + 0.5);
		if (size >= 2.6) {
			context.fillStyle = ink;
			const arm = size * 0.24;
			const thickness = Math.max(1, size * 0.1);
			const cx = x + size / 2;
			const cy = y + size / 2;
			context.fillRect(cx - thickness / 2, cy - arm, thickness, arm * 2);
			context.fillRect(cx - arm, cy - thickness / 2, arm * 2, thickness);
		}
	}

	function collectPatternRects(selector: string): Map<string, DOMRect> {
		const rects = new Map<string, DOMRect>();
		document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
			const key = el.dataset.patternKey;
			if (key) rects.set(key, el.getBoundingClientRect());
		});
		return rects;
	}

	function drawPattern(
		pattern: FieldPattern,
		rect: DOMRect,
		cell: number,
		live: string,
		ink: string,
		visibleHeight: number
	): void {
		if (rect.bottom < -40 || rect.top > visibleHeight + 40) return;
		const originCol = Math.round((rect.left - gridOffsetX) / cell);
		const originRow = Math.round((rect.top - gridOffsetY) / cell);
		for (let r = 0; r < pattern.rows; r += 1) {
			for (let c = 0; c < pattern.cols; c += 1) {
				if (!pattern.data[r * pattern.cols + c]) continue;
				drawPlusCell(
					ctx!,
					gridOffsetX + (originCol + c) * cell,
					gridOffsetY + (originRow + r) * cell,
					cell,
					live,
					ink
				);
			}
		}
	}

	function draw(now: number): void {
		if (!ctx || !width || !height) return;
		const { live, ink, snake: snakeColor, food: foodColor } = palette;
		const cell = cellSize;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.fillStyle = ink;
		ctx.fillRect(0, 0, width, height);

		const layout = getFieldGridLayout(width, height, cell);
		gridOffsetX = layout.offsetX;
		gridOffsetY = layout.offsetY;
		const cols = layout.cols;
		const rows = layout.rows;
		const minusW = Math.max(2, cell * 0.34);
		const minusH = Math.max(1, cell * 0.072);

		// Static minus field (all screens).
		ctx.fillStyle = live;
		ctx.globalAlpha = 0.55;
		for (let r = 0; r < rows; r += 1) {
			const cy = gridOffsetY + r * cell + cell / 2;
			for (let c = 0; c < cols; c += 1) {
				const cx = gridOffsetX + c * cell + cell / 2;
				ctx.fillRect(cx - minusW / 2, cy - minusH / 2, minusW, minusH);
			}
		}
		ctx.globalAlpha = 1;

		const nameRects = collectPatternRects('.wf-name');
		const indexRects = collectPatternRects('.wf-index');

		// Green snake follows the optimal BFS path to the apple/food cell.
		// It belongs to the works list field, so scroll shifts snap to grid rows like the names.
		const scrollCells = Math.round(((pageEl?.scrollTop ?? 0) + gridOffsetY) / cell);
		if (canHover && snake.length > 0) {
			// Apple: red in white mode, purple in black mode, with a tiny green leaf.
			const ax = gridOffsetX + apple.x * cell;
			const ay = gridOffsetY + (apple.y - scrollCells) * cell;
			drawPlusCell(ctx, ax, ay, cell, foodColor, ink);
			ctx.fillStyle = snakeColor;
			ctx.fillRect(ax + cell * 0.58, ay + cell * 0.04, cell * 0.3, cell * 0.14);
			ctx.fillRect(ax + cell * 0.68, ay - cell * 0.08, cell * 0.09, cell * 0.16);
			// Snake body from tail to head.
			for (let i = snake.length - 1; i >= 0; i -= 1) {
				const segment = snake[i]!;
				drawPlusCell(
					ctx,
					gridOffsetX + segment.x * cell,
					gridOffsetY + (segment.y - scrollCells) * cell,
					cell,
					snakeColor,
					ink
				);
			}
			// Tiny eyes on the head so the green chain reads as a snake.
			const head = snake[0]!;
			const headX = gridOffsetX + head.x * cell;
			const headY = gridOffsetY + (head.y - scrollCells) * cell;
			ctx.fillStyle = ink;
			ctx.fillRect(headX + cell * 0.24, headY + cell * 0.3, Math.max(1.5, cell * 0.12), Math.max(1.5, cell * 0.12));
			ctx.fillRect(headX + cell * 0.64, headY + cell * 0.3, Math.max(1.5, cell * 0.12), Math.max(1.5, cell * 0.12));
		}


		// Numbers and work names drawn directly into the field grid with plus cells.
		for (const row of workRows) {
			const indexPattern = indexPatterns[row.name];
			const indexRect = indexRects.get(`index:${row.name}`);
			if (indexPattern && indexRect) {
				drawPattern(indexPattern, indexRect, cell, live, ink, height);
			}
			const lines = namePatterns[row.name] ?? [];
			lines.forEach((namePattern, lineIndex) => {
				const nameRect = nameRects.get(`name:${row.name}:${lineIndex}`);
				if (nameRect) {
					drawPattern(namePattern, nameRect, cell, live, ink, height);
				}
			});
		}


		// Desktop-only plus-field underline with arrowhead at the growing tip.
		const hoveredEl = activeHover !== null ? activeNameEl : fadeNameEl;
		if (underlineProgress > 0.001 && hoveredEl) {
			const title = hoveredEl.dataset.title;
			const lineIndex = Number(hoveredEl.dataset.line ?? 0);
			const pattern = title ? namePatterns[title]?.[lineIndex] : undefined;
			const key = hoveredEl.dataset.patternKey;
			const rect = (key ? nameRects.get(key) : undefined) ?? hoveredEl.getBoundingClientRect();
			if (pattern) {
				const originCol = Math.round((rect.left - gridOffsetX) / cell);
				const originRow = Math.round((rect.top - gridOffsetY) / cell);
				const rowTop = gridOffsetY + (originRow + pattern.rows + 1) * cell;
				const count = Math.max(1, Math.ceil(pattern.cols * underlineProgress)) + 1;
				for (let i = 0; i < count; i += 1) {
					drawPlusCell(ctx, gridOffsetX + (originCol + i) * cell, rowTop, cell, live, ink);
				}
				// Right-pointing arrow at the right end with a two-field center.
				const baseCol = originCol + count;
				const tipCol = baseCol + 1;
				drawPlusCell(ctx, gridOffsetX + baseCol * cell, rowTop, cell, live, ink);
				drawPlusCell(ctx, gridOffsetX + tipCol * cell, rowTop, cell, live, ink);
				drawPlusCell(ctx, gridOffsetX + baseCol * cell, rowTop - cell, cell, live, ink);
				drawPlusCell(ctx, gridOffsetX + baseCol * cell, rowTop + cell, cell, live, ink);
			}
		}
	}

	function redraw(): void {
		if (animateFx) {
			wake();
			return;
		}
		requestAnimationFrame((now) => draw(now));
	}

	function tick(now: number): void {
		raf = 0;
		const dt = Math.min(50, Math.max(0, now - lastFrame));
		lastFrame = now;
		if (activeHover !== null) {
			underlineProgress = Math.min(1, underlineProgress + dt / 320);
		} else {
			underlineProgress = Math.max(0, underlineProgress - dt / 220);
			if (underlineProgress === 0) fadeNameEl = null;
		}
		if (animateFx && snake.length) {
			snakeAccumulator += dt;
			const stepMs = 130;
			while (snakeAccumulator >= stepMs) {
				snakeAccumulator -= stepMs;
				stepSnake();
			}
		}
		draw(now);
		if (animateFx) {
			raf = requestAnimationFrame(tick);
		}
	}

	function wake(): void {
		if (!animateFx || raf) return;
		lastFrame = performance.now();
		raf = requestAnimationFrame(tick);
	}

	function enterRow(index: number, event: Event): void {
		if (!canHover) return;
		const link = event.currentTarget as HTMLElement | null;
		const nameEl = link?.querySelector<HTMLElement>('.wf-name') ?? null;
		if (!nameEl) return;
		hoveredIndex = index;
		activeHover = index;
		activeNameEl = nameEl;
		fadeNameEl = null;
		if (reducedMotion) {
			underlineProgress = 1;
			draw(performance.now());
			return;
		}
		underlineProgress = 0;
		wake();
	}

	function leaveRow(index: number): void {
		if (!canHover || activeHover !== index) return;
		hoveredIndex = null;
		fadeNameEl = activeNameEl;
		activeHover = null;
		activeNameEl = null;
		if (reducedMotion) {
			underlineProgress = 0;
			fadeNameEl = null;
			draw(performance.now());
			return;
		}
		wake();
	}

	function setupCanvas(): void {
		if (!canvasEl) return;
		buildAllPatterns();
		const rect = canvasEl.getBoundingClientRect();
		width = Math.max(1, Math.round(rect.width));
		height = Math.max(1, Math.round(rect.height));
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvasEl.width = Math.round(width * dpr);
		canvasEl.height = Math.round(height * dpr);
		ctx = canvasEl.getContext('2d');
		gridCols = Math.ceil(width / cellSize);
		gridRows = Math.ceil(height / cellSize);
		initSnake();
		draw(performance.now());
	}

	function onResize(): void {
		setupCanvas();
		if (animateFx && activeHover !== null) wake();
	}

	onMount(() => {
		const storedTheme = localStorage.getItem('life-theme');
		if (storedTheme === 'light' || storedTheme === 'dark') {
			isLight = storedTheme === 'light';
		} else {
			isLight = !window.matchMedia('(prefers-color-scheme: dark)').matches;
		}
		canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
		reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		animateFx = canHover && !reducedMotion;

		setupCanvas();
		if (animateFx) wake();
		window.addEventListener('resize', onResize);
		const onScroll = () => {
			if (canHover) redraw();
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		const scroller = pageEl;
		scroller?.addEventListener('scroll', onScroll, { passive: true });

		return () => {
			if (raf) cancelAnimationFrame(raf);
			window.removeEventListener('resize', onResize);
			window.removeEventListener('scroll', onScroll);
			scroller?.removeEventListener('scroll', onScroll);
		};
	});
</script>

<svelte:head>
	<title>Work — Adrián Fernández</title>
	<meta
		name="description"
		content="Selected work by Adrián Fernández: web experiments, 3D worlds, shaders and small tools."
	/>
</svelte:head>

	<div
		class="works-root"
		class:is-light={isLight}
		style={`--field-live:${palette.live};--field-ink:${palette.ink};--field-text:${palette.text};--field-text-color:${palette.text};--field-surface:${isLight ? '#e9e6dc' : '#08080c'};--grid:${GRID_SIZE}px;--cell:${cellSize}px;`}
	>
		<canvas class="wf-bg" bind:this={canvasEl} aria-hidden="true"></canvas>

		<div class="works-page" bind:this={pageEl}>
			<PageBar tag="header">
				<Link href="/" tone="muted" direction="back">Home</Link>
				<Text variant="meta" tone="muted">Selected work / {String(works.length).padStart(2, '0')}</Text>
				<nav class="wf-top-nav" aria-label="Work navigation">
					<Link href="/about" tone="muted">About</Link>
					<Link href="/blog" tone="muted">Notes</Link>
					<Link href="/write" tone="muted">Write</Link>
				</nav>
			</PageBar>

			<main class="wf-main">
			<ol class="wf-list" aria-label="Selected projects">
				{#each workRows as row (row.name)}
					<li class="wf-row" class:is-hovered={hoveredIndex === row.index}>
						<a
							class="wf-link"
							href={row.href}
							aria-label={row.category && row.year ? `${row.name} — ${row.category}, ${row.year}` : row.name}
							onpointerenter={(event) => enterRow(row.index, event)}
							onpointerleave={() => leaveRow(row.index)}
							onfocus={(event) => enterRow(row.index, event)}
							onblur={() => leaveRow(row.index)}
						>
							<span
								class="wf-index"
								data-title={row.name}
								data-pattern-key={`index:${row.name}`}
								data-pattern-cols={indexPatterns[row.name]?.cols ?? 0}
								data-pattern-rows={indexPatterns[row.name]?.rows ?? 0}
								data-pattern={indexPatterns[row.name]?.data.join('') ?? ''}
								style={`width:${indexWidth(row.name)};height:${patternHeight()};`}
								aria-hidden="true"
							></span>
							<span class="wf-name-lines" aria-hidden="true">
								{#each namePatterns[row.name] ?? [] as linePattern, lineIndex (lineIndex)}
									<span
										class="wf-name"
										data-title={row.name}
										data-pattern-key={`name:${row.name}:${lineIndex}`}
										data-line={lineIndex}
										data-pattern-cols={linePattern.cols}
										data-pattern-rows={linePattern.rows}
										data-pattern={linePattern.data.join('')}
										style={`width:${linePattern.cols * cellSize}px;height:${CHAR_HEIGHT * cellSize}px;`}
									></span>
								{/each}
							</span>
						</a>
					</li>
				{/each}
			</ol>
			</main>

			<section class="works-notes" aria-label="Project notes">
				<div class="works-notes__head">
					<Text variant="meta" tone="red">Project notes</Text>
					<Text variant="meta" tone="muted">Selected work / {String(works.length).padStart(2, '0')}</Text>
				</div>
				<div class="works-grid">
					{#each works as work, index (work.title)}
						<WorkCard
							href={`/works/${work.title}`}
							title={workDisplayName(work.title)}
							description={WORK_CARD_NOTES[work.title] ?? ''}
							index={index}
							year={work.year}
							category={work.category}
							cover={`/garden-gallery/${work.title}.png`}
							externalHref={work.href}
						/>
					{/each}
				</div>
			</section>

			<PageBar tag="footer">
				<Link href="/" tone="muted" direction="back">Home</Link>
				<nav class="wf-top-nav" aria-label="Footer navigation">
					<Link href="/about" tone="muted">About</Link>
					<Link href="/blog" tone="muted">Notes</Link>
					{#each LEGAL_LINKS as link (link.href)}
						<Link href={link.href} tone="muted">{link.label}</Link>
					{/each}
				</nav>
			</PageBar>
		</div>
	</div>

<style>
	:global(html),
	:global(body) {
		margin: 0;
	}

	.works-root {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		position: fixed;
		inset: 0;
		z-index: 1;
		overflow: hidden;
		background: var(--field-ink);
		color: var(--field-text);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		-webkit-font-smoothing: antialiased;
	}

	.works-page {
		position: absolute;
		inset: 0;
		z-index: 1;
		overflow-y: auto;
		background: transparent;
		color: var(--field-text);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		-webkit-font-smoothing: antialiased;
	}

	.wf-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		display: block;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	.wf-main {
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		justify-content: center;
		width: 100%;
		min-height: calc(100svh - 120px);
		margin: 0;
		padding: calc(var(--cell) * 2) 0 calc(var(--cell) * 5);
		box-sizing: border-box;
	}

	.wf-list {
		display: flex;
		flex-direction: column;
		gap: calc(var(--cell) * 4);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.wf-row {
		position: relative;
	}

	.wf-link {
		display: inline-flex;
		align-items: center;
		gap: var(--cell);
		color: inherit;
		text-decoration: none;
		-webkit-tap-highlight-color: transparent;
	}

	.wf-link:focus-visible {
		outline: 1px solid var(--field-live);
		outline-offset: 6px;
	}

	.wf-index,
	.wf-name {
		display: block;
		pointer-events: none;
	}

	.wf-name-lines {
		display: flex;
		flex-direction: column;
		gap: calc(var(--cell) * 1);
		pointer-events: none;
	}

	@media (max-width: 1100px) {
		.wf-main {
			padding: calc(var(--cell) * 1) 0 calc(var(--cell) * 5);
		}
	}

	@media (max-width: 860px) {
		.wf-main {
			justify-content: center;
			padding: 28px 12px 56px;
		}

		.wf-list {
			gap: calc(var(--cell) * 4);
		}

		.wf-link {
			gap: var(--cell);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.wf-link {
			transition: none;
		}
	}

	.wf-top-nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 18px;
	}

	.works-notes {
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		width: calc(var(--grid) * 47);
		max-width: 100%;
		margin: 0 auto;
		padding: calc(var(--grid) * 3) var(--grid) calc(var(--grid) * 4);
		box-sizing: border-box;
	}

	.works-notes__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 8px 18px;
	}

	.works-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--grid);
	}

	@media (max-width: 1180px) {
		.works-notes {
			width: calc(var(--grid) * 35);
		}
	}

	@media (max-width: 1040px) {
		.works-grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 880px) {
		.works-notes {
			width: calc(var(--grid) * 31);
		}
	}

	@media (max-width: 760px) {
		.works-notes {
			width: calc(var(--grid) * 14);
			padding-top: calc(var(--grid) * 2);
		}
	}
</style>

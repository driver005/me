<script lang="ts">
	import { onMount } from 'svelte';
	import GardenCubeCanvas from '$lib/garden/GardenCubeCanvas.svelte';
	import { CHAR_HEIGHT, textToPattern, type CharFieldPattern } from '$lib/works/char-grid';
	import { FIELD_CELL, getAnchoredGridLayout, measureSharedGridAnchor } from '$lib/design/field-grid';
	import { readFieldPalette, type FieldPalette } from '$lib/design/field-theme';
	import {
		COMPACT_GLYPHS,
		COMPACT_LAST_NAME,
		COMPACT_NAME,
		MOBILE_GLYPHS,
		TEST_NAME_LINES
	} from '$lib/data/home';
	import { TEST_ICON_PATTERNS, testIconPlacements } from '$lib/design/test-field-art';

	let palette = $state<FieldPalette>(readFieldPalette());

	type FieldHit = {
		id: string;
		label: string;
		href: string;
		x: number;
		y: number;
		w: number;
		h: number;
	};

	let canvasEl: HTMLCanvasElement | undefined = $state();
	let ctx: CanvasRenderingContext2D | null = null;
	let width = 0;
	let height = 0;
	let dpr = 1;
	let namePatterns: CharFieldPattern[] = [];
	let maxCols = 1;
	let totalRows = 1;
	let cell = FIELD_CELL;
	let fieldHits = $state<FieldHit[]>([]);

	function computePatterns(): void {
		namePatterns = TEST_NAME_LINES.map((line) => textToPattern(line));
		maxCols = Math.max(...namePatterns.map((pattern) => pattern.cols));
		totalRows = namePatterns.length * CHAR_HEIGHT + (namePatterns.length - 1);
	}

	function paintPlusCell(px: number, py: number, size: number): void {
		if (!ctx) return;
		ctx.fillStyle = palette.live;
		ctx.fillRect(px, py, size + 0.5, size + 0.5);
		if (size >= 2.6) {
			const arm = size * 0.22;
			const thickness = Math.max(1.4, size * 0.075);
			const cx = px + size / 2;
			const cy = py + size / 2;
			ctx.fillStyle = palette.ink;
			ctx.fillRect(cx - thickness / 2, cy - arm, thickness, arm * 2);
			ctx.fillRect(cx - arm, cy - thickness / 2, arm * 2, thickness);
		}
	}

	function drawFieldIcons(gridCols: number, gridRows: number, offsetX: number, offsetY: number): void {
		const placements = testIconPlacements(gridCols, gridRows);
		if (!placements) {
			fieldHits = [];
			return;
		}
		const hits: FieldHit[] = [];
		TEST_ICON_PATTERNS.forEach((icon, index) => {
			const place = placements[index]!;
			for (let r = 0; r < icon.pattern.rows; r += 1) {
				for (let c = 0; c < icon.pattern.cols; c += 1) {
					if (!icon.pattern.data[r * icon.pattern.cols + c]) continue;
					paintPlusCell(
						offsetX + (place.col + c) * cell,
						offsetY + (place.row + r) * cell,
						cell
					);
				}
			}
			hits.push({
				id: icon.id,
				label: icon.label,
				href: icon.href,
				x: offsetX + place.col * cell,
				y: offsetY + place.row * cell,
				w: icon.pattern.cols * cell,
				h: icon.pattern.rows * cell
			});
		});
		fieldHits = hits;
	}

	function getHeroGridLayout() {
		const anchor = measureSharedGridAnchor();
		return getAnchoredGridLayout(width, height, cell, anchor?.x ?? 0, anchor?.y ?? 0);
	}

	const compactLettersFor = (text: string): string[][] =>
		[...text].map((ch) => COMPACT_GLYPHS[ch] ?? COMPACT_GLYPHS['?'] ?? ['111', '111', '111', '111']);

	function drawCompactColumn(
		letters: string[][],
		startCol: number,
		startRow: number,
		offsetX: number,
		offsetY: number
	): number {
		let row = startRow;
		letters.forEach((rows) => {
			rows.forEach((line, r) => {
				[...line].forEach((bit, c) => {
					if (bit !== '1') return;
					paintPlusCell(
						offsetX + (startCol + c) * cell,
						offsetY + (row + r) * cell,
						cell
					);
				});
			});
			row += rows.length + 1;
		});
		return row - 1;
	}

	function drawCompactWord(
		text: string,
		startCol: number,
		startRow: number,
		offsetX: number,
		offsetY: number
	): void {
		let col = startCol;
		compactLettersFor(text).forEach((rows) => {
			rows.forEach((line, r) => {
				[...line].forEach((bit, c) => {
					if (bit !== '1') return;
					paintPlusCell(
						offsetX + (col + c) * cell,
						offsetY + (startRow + r) * cell,
						cell
					);
				});
			});
			col += 4;
		});
	}

	function drawCompactMobileName(
		offsetX: number,
		offsetY: number,
		gridCols: number,
		gridRows: number
	): void {
		const letters = [...COMPACT_NAME].map(
			(ch) => MOBILE_GLYPHS[ch] ?? MOBILE_GLYPHS['?'] ?? ['1111', '1001', '1001', '1111']
		);
		const startCol = Math.max(0, Math.floor((gridCols - 4) / 2));
		const totalRows = letters.length * 4 + Math.max(0, letters.length - 1);
		const startRow = Math.max(0, Math.round((gridRows - totalRows) / 2));
		drawCompactColumn(letters, startCol, startRow, offsetX, offsetY);
	}

	function drawCompactTabletName(
		offsetX: number,
		offsetY: number,
		gridCols: number,
		gridRows: number
	): void {
		const fitsFullLastLine = width >= 15 * 3 * cell + 14 * cell + cell * 2;
		const lines = fitsFullLastLine
			? [COMPACT_NAME, COMPACT_LAST_NAME]
			: [COMPACT_NAME, COMPACT_LAST_NAME.slice(0, 4), COMPACT_LAST_NAME.slice(4)];
		const totalRows = lines.length * 4 + Math.max(0, lines.length - 1);
		const startRow = Math.max(0, Math.round((gridRows - totalRows) / 2));
		lines.forEach((line, index) => {
			const lineCols = line.length * 3 + Math.max(0, line.length - 1);
			const startCol = Math.max(0, Math.floor((gridCols - lineCols) / 2));
			drawCompactWord(line, startCol, startRow + index * 5, offsetX, offsetY);
		});
	}

	function draw(): void {
		if (!ctx || !canvasEl) return;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, width, height);
		const layout = getHeroGridLayout();
		const gridCols = layout.cols;
		const gridRows = layout.rows;
		const offsetX = layout.offsetX;
		const offsetY = layout.offsetY;

		const nameFits = maxCols * cell <= width && totalRows * cell <= height;
		const isMobile = width <= 760;
		const showIcons = nameFits || (!isMobile && width >= 900 && height >= 850);
		if (showIcons) drawFieldIcons(gridCols, gridRows, offsetX, offsetY);
		else fieldHits = [];

		if (nameFits) {
			const originCol = Math.floor((gridCols - maxCols) / 2);
			const originRow = Math.floor((gridRows - totalRows) / 2);
			for (let index = 0; index < namePatterns.length; index += 1) {
				const pattern = namePatterns[index]!;
				const lineCol = originCol + Math.floor((maxCols - pattern.cols) / 2);
				const lineRow = originRow + index * (CHAR_HEIGHT + 1);
				for (let r = 0; r < pattern.rows; r += 1) {
					for (let c = 0; c < pattern.cols; c += 1) {
						if (!pattern.data[r * pattern.cols + c]) continue;
						paintPlusCell(
							offsetX + (lineCol + c) * cell,
							offsetY + (lineRow + r) * cell,
							cell
						);
					}
				}
			}
		} else if (isMobile) {
			drawCompactMobileName(offsetX, offsetY, gridCols, gridRows);
		} else {
			drawCompactTabletName(offsetX, offsetY, gridCols, gridRows);
		}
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
		cell = FIELD_CELL;
		draw();
	}

	function onResize(): void {
		setupCanvas();
	}

	function onFieldLinkClick(event: MouseEvent, hit: FieldHit): void {
		if (hit.id !== 'gallery') return;
		event.preventDefault();
		document.querySelector('.blog-page')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	onMount(() => {
		palette = readFieldPalette();
		computePatterns();
		setupCanvas();
		const themeQuery = window.matchMedia('(prefers-color-scheme: light)');
		const onThemeChange = () => {
			palette = readFieldPalette();
			draw();
		};
		themeQuery.addEventListener('change', onThemeChange);
		window.addEventListener('resize', onResize);
		return () => {
			themeQuery.removeEventListener('change', onThemeChange);
			window.removeEventListener('resize', onResize);
		};
	});
</script>

<div class="test-page">
	<canvas class="test-name-canvas" bind:this={canvasEl} aria-hidden="true"></canvas>
	<a class="test-cube-wrap" href="/room" aria-label="Adrián Fernández — Room" title="Open the room">
		<GardenCubeCanvas color={palette.live} opaque />
	</a>
	<nav class="test-field-links" aria-label="Site links">
		{#each fieldHits as hit (hit.id)}
			<a
				class="test-field-link"
				href={hit.href}
				aria-label={hit.label}
				title={hit.label}
				onclick={(event) => onFieldLinkClick(event, hit)}
				style={`left:${hit.x}px;top:${hit.y}px;width:${hit.w}px;height:${hit.h}px;`}
			></a>
		{/each}
	</nav>
</div>

<style>
	:global(html),
	:global(body) {
		margin: 0;
	}

	.test-page {
		--pointer-stroke: #f7f5ee;
		--grid: 24px;
		--cube-size: clamp(190px, 24vw, 320px);
		position: relative;
		z-index: 2;
		width: 100%;
		height: 100svh;
		min-height: 520px;
		overflow: hidden;
		background: transparent;
		color: #ff3b30;
		cursor: none;
		user-select: none;
		-webkit-user-select: none;
	}

	.test-name-canvas {
		position: absolute;
		inset: 0;
		z-index: 1;
		display: block;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	.test-field-links {
		position: absolute;
		inset: 0;
		z-index: 4;
		pointer-events: none;
	}

	.test-field-link {
		position: absolute;
		display: block;
		border: 0;
		background: transparent;
		outline: none;
		pointer-events: auto;
	}

	.test-cube-wrap {
		position: absolute;
		left: 50%;
		top: 50%;
		z-index: 2;
		display: block;
		width: var(--cube-size);
		height: var(--cube-size);
		transform: translate(-50%, -50%);
		pointer-events: auto;
		-webkit-tap-highlight-color: transparent;
		animation: cube-blink 3.4s ease-in-out infinite;
	}

	.test-cube-wrap:hover,
	.test-cube-wrap:focus-visible {
		animation: none;
		filter: drop-shadow(0 0 22px rgba(255, 59, 48, 0.55));
	}

	.test-cube-wrap:focus-visible {
		outline: 2px solid #ff3b30;
		outline-offset: 12px;
	}

	@keyframes cube-blink {
		0%,
		28%,
		36%,
		44%,
		100% {
			opacity: 1;
			transform: translate(-50%, -50%) scale(1);
			filter: drop-shadow(0 0 0 rgba(255, 59, 48, 0));
		}
		32%,
		40% {
			opacity: 0.22;
			transform: translate(-50%, -50%) scale(0.96);
			filter: drop-shadow(0 0 20px rgba(255, 59, 48, 0.75));
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.test-cube-wrap {
			animation: none;
		}
	}

	@media (max-width: 760px) {
		.test-page {
			--cube-size: clamp(150px, 44vw, 200px);
		}

	}

	@media (pointer: coarse) {
		.test-page {
			cursor: auto;
		}

		.test-pointer {
			display: none;
		}
	}
</style>

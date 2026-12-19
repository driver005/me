<script lang="ts">
	import { onMount } from 'svelte';
	import { readFieldPalette, type FieldPalette } from '$lib/design/field-theme';
	import {
		playIntroNote,
		setSiteMusicLevel,
		SITE_INTRO_KEY,
		startSiteMusic
	} from '$lib/audio/site-music';
	import { CHAR_HEIGHT, textToPattern, type CharFieldPattern } from '$lib/works/char-grid';
	import { GRID_SIZE } from '$lib/const/grid';
	import { getAnchoredGridLayout } from '$lib/design/field-grid';
	import { COMPACT_GLYPHS, COMPACT_NAME, MOBILE_GLYPHS } from '$lib/design/test-field-art';

	let { onComplete }: { onComplete: () => void } = $props();

	const GREETING_LINES_DESKTOP = ["I'm Adrián", 'welcome', 'to my', 'portfolio'];
	const GREETING_LINES_MOBILE = ['I am Adrián', 'and welcome', 'to my', 'portfolio'];
	const THINKING = 'MHHH?';
	const PITCHES = [
		{ row: 25, freq: 392.0 },
		{ row: 17, freq: 440.0 },
		{ row: 9, freq: 493.88 },
		{ row: 1, freq: 587.33 },
		{ row: 9, freq: 523.25 },
		{ row: 17, freq: 493.88 },
		{ row: 25, freq: 440.0 },
		{ row: 17, freq: 493.88 },
		{ row: 9, freq: 523.25 },
		{ row: 1, freq: 587.33 },
		{ row: 9, freq: 523.25 },
		{ row: 17, freq: 493.88 },
		{ row: 9, freq: 523.25 },
		{ row: 1, freq: 587.33 }
	];
	const NOTES = PITCHES.map((note, i) => ({
		...note,
		col: PITCHES.length <= 1 ? 0 : i / (PITCHES.length - 1)
	}));
	const NOTE_ROWS = [
		'000001',
		'000001',
		'000001',
		'000001',
		'011111',
		'111111',
		'111111',
		'011111'
	];

	function makePattern(rows: string[]): CharFieldPattern {
		const cols = Math.max(...rows.map((row) => row.length));
		const data = new Uint8Array(cols * rows.length);
		for (let r = 0; r < rows.length; r += 1) {
			for (let c = 0; c < rows[r]!.length; c += 1) {
				if (rows[r]![c] === '1') data[r * cols + c] = 1;
			}
		}
		return { cols, rows: rows.length, data };
	}

	const notePattern = makePattern(NOTE_ROWS);

	let visible = $state(true);
	let leaving = $state(false);
	let palette = $state<FieldPalette>(readFieldPalette());
	let canvasEl: HTMLCanvasElement | undefined = $state();

	let ctx: CanvasRenderingContext2D | null = null;
	let bgCanvas: HTMLCanvasElement | null = null;
	let width = 0;
	let height = 0;
	let dpr = 1;
	let cell = GRID_SIZE;
	let lines = GREETING_LINES_DESKTOP;
	let greetingTotal = GREETING_LINES_DESKTOP.join('').length;
	let canCanvasGreeting = true;
	let thinkingText = THINKING;
	let gridOffsetX = 0;
	let gridOffsetY = 0;
	let gridCols = 1;
	let gridRows = 1;
	let staffSpacing = 7;
	let skipMusic = false;
	let raf = 0;
	let runToken = 0;
	let finished = false;
	let reducedMotion = false;

	let greetingCount = $state(0);
	let staffVisible = $state(false);
	let staffProgress = $state(0);
	let showThinking = $state(false);
	let thinkingCount = $state(0);
	let noteCount = $state(0);
	let revealStage = $state(false);
	let revealMode = $state<'paint' | 'erase'>('paint');
	let revealProgress = $state(0);

	const patternCache = new Map<string, CharFieldPattern>();

	function getPattern(text: string): CharFieldPattern | null {
		if (!text) return null;
		let pattern = patternCache.get(text);
		if (!pattern) {
			pattern = textToPattern(text);
			patternCache.set(text, pattern);
		}
		return pattern;
	}

	function sleep(ms: number): Promise<void> {
		return new Promise((resolve) => setTimeout(resolve, ms));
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

	function drawPattern(pattern: CharFieldPattern, originCol: number, originRow: number): void {
		if (!ctx) return;
		const { live, ink } = palette;
		for (let r = 0; r < pattern.rows; r += 1) {
			for (let c = 0; c < pattern.cols; c += 1) {
				if (!pattern.data[r * pattern.cols + c]) continue;
				drawPlusCell(
					ctx,
					gridOffsetX + (originCol + c) * cell,
					gridOffsetY + (originRow + r) * cell,
					cell,
					live,
					ink
				);
			}
		}
	}

	function buildBackground(): void {
		const bg = document.createElement('canvas');
		bg.width = Math.round(width * dpr);
		bg.height = Math.round(height * dpr);
		const bctx = bg.getContext('2d');
		if (!bctx) {
			bgCanvas = bg;
			return;
		}
		const { live, ink } = palette;
		bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		bctx.fillStyle = ink;
		bctx.fillRect(0, 0, width, height);

		const cols = gridCols;
		const rows = gridRows;
		const minusW = Math.max(6, cell * 0.34);
		const minusH = Math.max(1.8, cell * 0.075);
		bctx.fillStyle = live;
		bctx.globalAlpha = 0.55;
		for (let r = 0; r < rows; r += 1) {
			const cy = gridOffsetY + r * cell + cell / 2;
			for (let c = 0; c < cols; c += 1) {
				const cx = gridOffsetX + c * cell + cell / 2;
				bctx.fillRect(cx - minusW / 2, cy - minusH / 2, minusW, minusH);
			}
		}
		bctx.globalAlpha = 1;
		bgCanvas = bg;
	}

	function layout(): void {
		lines = width <= 640 ? GREETING_LINES_MOBILE : GREETING_LINES_DESKTOP;
		greetingTotal = lines.join('').length;
		cell = GRID_SIZE;
		const anchor = document.querySelector('.blog-inner');
		const rect = anchor?.getBoundingClientRect();
		const anchored = getAnchoredGridLayout(width, height, cell, rect?.left ?? 0, rect?.top ?? 0);
		gridCols = anchored.cols;
		gridRows = anchored.rows;
		gridOffsetX = anchored.offsetX;
		gridOffsetY = anchored.offsetY;
		let maxCols = 1;
		for (const line of lines) {
			const pattern = getPattern(line);
			if (pattern) maxCols = Math.max(maxCols, pattern.cols);
		}
		const totalRows = lines.length * CHAR_HEIGHT + (lines.length - 1);
		canCanvasGreeting = maxCols <= gridCols && totalRows <= gridRows;
		thinkingText = gridCols >= 32 ? THINKING : 'M?';
		staffSpacing = Math.max(3, Math.min(7, Math.floor((gridRows - 10) / 4)));
		skipMusic = width < 1200 || window.matchMedia('(pointer: coarse)').matches;
		if (patternCache.size > 500) patternCache.clear();
		buildBackground();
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
		layout();
	}

	function compactGreetingCells(): { col: number; row: number }[] {
		const letters = [...COMPACT_NAME].map((ch) => COMPACT_GLYPHS[ch] ?? COMPACT_GLYPHS['?']!);
		const cells: { col: number; row: number }[] = [];
		if (width <= 760) {
			const mobileLetters = [...COMPACT_NAME].map(
				(ch) => MOBILE_GLYPHS[ch] ?? MOBILE_GLYPHS['?'] ?? ['1111', '1001', '1001', '1111']
			);
			const totalRows =
				mobileLetters.reduce((sum, rows) => sum + rows.length, 0) + mobileLetters.length - 1;
			const startCol = Math.max(0, Math.floor((gridCols - 4) / 2));
			let row = Math.max(0, Math.round((gridRows - totalRows) / 2));
			mobileLetters.forEach((rows) => {
				rows.forEach((line, r) => {
					[...line].forEach((bit, c) => {
						if (bit === '1') cells.push({ col: startCol + c, row: row + r });
					});
				});
				row += rows.length + 1;
			});
		} else {
			const band = Math.max(...letters.map((rows) => rows.length));
			const totalCols = letters.length * 4 - 1;
			const startCol = Math.max(0, Math.floor((gridCols - totalCols) / 2));
			const startRow = Math.max(0, Math.floor((gridRows - band) / 2));
			letters.forEach((rows, letterIndex) => {
				const letterCol = startCol + letterIndex * 4;
				const rowOffset = band - rows.length;
				rows.forEach((line, r) => {
					[...line].forEach((bit, c) => {
						if (bit === '1') cells.push({ col: letterCol + c, row: startRow + rowOffset + r });
					});
				});
			});
		}
		return cells;
	}

	function drawGreeting(now: number): void {
		if (!ctx) return;
		if (!canCanvasGreeting) {
			const cells = compactGreetingCells();
			const visible = Math.ceil(
				(cells.length * Math.max(0, Math.min(1, greetingCount / Math.max(1, greetingTotal))))
			);
			const { live, ink } = palette;
			for (let i = 0; i < visible; i += 1) {
				const cellPos = cells[i]!;
				drawPlusCell(
					ctx,
					gridOffsetX + cellPos.col * cell,
					gridOffsetY + cellPos.row * cell,
					cell,
					live,
					ink
				);
			}
			return;
		}
		const totalRows = lines.length * CHAR_HEIGHT + (lines.length - 1);
		const topRow = Math.floor((gridRows - totalRows) / 2);

		let consumed = 0;
		let cursorLine = lines.length - 1;
		let cursorChars = lines[lines.length - 1]!.length;
		for (let i = 0; i < lines.length; i += 1) {
			const end = consumed + lines[i]!.length;
			if (greetingCount <= end) {
				cursorLine = i;
				cursorChars = Math.max(0, Math.min(lines[i]!.length, greetingCount - consumed));
				break;
			}
			consumed = end;
		}

		for (let i = 0; i < lines.length; i += 1) {
			const line = lines[i]!;
			const full = getPattern(line);
			if (!full) continue;
			const row = topRow + i * (CHAR_HEIGHT + 1);
			const leftCol = Math.floor((gridCols - full.cols) / 2);
			const start = lines.slice(0, i).reduce((sum, item) => sum + item.length, 0);
			const count = Math.max(0, Math.min(line.length, greetingCount - start));
			if (count > 0) {
				const pattern = getPattern(line.slice(0, count));
				if (pattern) drawPattern(pattern, leftCol, row);
			}
			if (i === cursorLine) {
				const blinkOn = Math.floor(now / 500) % 2 === 0;
				if (blinkOn) {
					const prefix = line.slice(0, cursorChars);
					const prefixPattern = getPattern(prefix);
					const cursorCol = Math.min(gridCols - 1, leftCol + (prefixPattern?.cols ?? 0));
					const { live, ink } = palette;
					for (let r = 0; r < CHAR_HEIGHT; r += 1) {
						drawPlusCell(
							ctx,
							gridOffsetX + cursorCol * cell,
							gridOffsetY + (row + r) * cell,
							cell,
							live,
							ink
						);
					}
				}
			}
		}
	}

	function drawMusic(now: number): void {
		if (!ctx) return;
		const { live, ink } = palette;
		const maxStaffCols = Math.max(notePattern.cols, gridCols - 2);
		const staffCols = Math.min(maxStaffCols, 56);
		const staffLeft = Math.max(0, Math.floor((gridCols - staffCols) / 2));
		const totalRows = 4 * staffSpacing + 10;
		const staffTopRow = Math.max(0, Math.floor((gridRows - totalRows) / 2));

		// Each melody line is a true grid row made of active plus-field cells.
		const lineStartCol = 1;
		const lineEndCol = Math.max(lineStartCol + 1, gridCols - 1);
		const lineTotalCols = lineEndCol - lineStartCol;
		const revealedCols = Math.ceil(lineTotalCols * Math.max(0, Math.min(1, staffProgress)));
		for (let i = 0; i < 5; i += 1) {
			const row = staffTopRow + i * staffSpacing;
			for (let k = 0; k < revealedCols; k += 1) {
				const col = lineStartCol + k;
				drawPlusCell(
					ctx,
					gridOffsetX + col * cell,
					gridOffsetY + row * cell,
					cell,
					live,
					ink
				);
			}
		}

		// Thinking text written in plus fields below the lines.
		if (showThinking || thinkingCount > 0) {
			const text = thinkingText.slice(0, thinkingCount);
			const pattern = getPattern(text);
			const thinkRow = staffTopRow + 4 * staffSpacing + 3;
			const fullPattern = getPattern(thinkingText);
			const leftCol = Math.floor((gridCols - (fullPattern?.cols ?? pattern?.cols ?? 0)) / 2);
			if (pattern) drawPattern(pattern, leftCol, thinkRow);
			if (showThinking) {
				const blinkOn = Math.floor(now / 500) % 2 === 0;
				if (blinkOn) {
					const cursorCol = Math.min(
						gridCols - 1,
						leftCol + (pattern?.cols ?? 0)
					);
					for (let r = 0; r < CHAR_HEIGHT; r += 1) {
						drawPlusCell(
							ctx,
							gridOffsetX + cursorCol * cell,
							gridOffsetY + (thinkRow + r) * cell,
							cell,
							live,
							ink
						);
					}
				}
			}
		}

		// Notes appear one by one along the staff in the same plus-field grid.
		for (let i = 0; i < Math.min(noteCount, NOTES.length); i += 1) {
			const note = NOTES[i]!;
			const noteCol =
				staffLeft +
				Math.round(note.col * Math.max(0, staffCols - notePattern.cols));
			const pitchRow = Math.round(((note.row - 1) / 8) * staffSpacing);
			drawPattern(notePattern, noteCol, staffTopRow + pitchRow);
		}
	}

	function drawMinusCell(x: number, y: number, size: number): void {
		if (!ctx) return;
		const minusW = Math.max(5, size * 0.34);
		const minusH = Math.max(1.6, size * 0.072);
		ctx.fillStyle = palette.live;
		ctx.fillRect(x + (size - minusW) / 2, y + (size - minusH) / 2, minusW, minusH);
	}

	function drawReveal(sweep: number, mode: 'paint' | 'erase'): void {
		if (!ctx || !width || !height) return;
		const { live, ink } = palette;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.globalAlpha = 1;
		ctx.fillStyle = ink;
		ctx.fillRect(0, 0, width, height);
		const cols = gridCols;
		const rows = gridRows;
		const front = sweep * (cols + 2) - 1;
		for (let c = 0; c < cols; c += 1) {
			const passed = Math.max(0, Math.min(1, front - c));
			const active = mode === 'paint' ? passed : 1 - passed;
			for (let r = 0; r < rows; r += 1) {
				const x = gridOffsetX + c * cell;
				const y = gridOffsetY + r * cell;
				if (active <= 0) {
					ctx.globalAlpha = 1;
					drawMinusCell(x, y, cell);
				} else if (active >= 1) {
					ctx.globalAlpha = 1;
					drawPlusCell(ctx, x, y, cell, live, ink);
				} else {
					ctx.globalAlpha = active;
					drawPlusCell(ctx, x, y, cell, live, ink);
					ctx.globalAlpha = 1 - active;
					drawMinusCell(x, y, cell);
					ctx.globalAlpha = 1;
				}
			}
		}
		ctx.globalAlpha = 1;
	}
	async function animateReveal(
		duration: number,
		mode: 'paint' | 'erase',
		token: number
	): Promise<void> {
		revealMode = mode;
		revealProgress = 0;
		const start = performance.now();
		await new Promise<void>((resolve) => {
			const step = (now: number) => {
				if (token !== runToken) {
					resolve();
					return;
				}
				const t = Math.min(1, (now - start) / duration);
				revealProgress = t;
				if (t < 1) requestAnimationFrame(step);
				else resolve();
			};
			requestAnimationFrame(step);
		});
	}

	async function runRevealTransition(token: number): Promise<void> {
		revealStage = true;
		await animateReveal(720, 'paint', token);
		if (token !== runToken) return;
		await sleep(140);
		if (token !== runToken) return;
		await animateReveal(760, 'erase', token);
	}
	function draw(now: number): void {
		if (!ctx || !width || !height) return;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, canvasEl?.width ?? 0, canvasEl?.height ?? 0);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		if (revealStage) {
			drawReveal(revealProgress, revealMode);
			return;
		}
		if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0, width, height);
		if (staffVisible) drawMusic(now);
		else drawGreeting(now);
	}

	function loop(now: number): void {
		if (!visible) return;
		draw(now);
		raf = requestAnimationFrame(loop);
	}

	function finish(): void {
		if (finished) return;
		finished = true;
		runToken += 1;
		if (raf) cancelAnimationFrame(raf);
		raf = 0;
		document.documentElement.classList.remove('site-intro-open');
		window.removeEventListener('keydown', onKeydown);
		window.removeEventListener('resize', onResize);
		visible = false;
		onComplete();
	}

	function skip(): void {
		if (finished || leaving) return;
		runToken += 1;
		setSiteMusicLevel(1, 120);
		startSiteMusic(320);
		leaving = true;
		setTimeout(finish, 240);
	}

	function onKeydown(event: KeyboardEvent): void {
		if (event.key === 'Enter' || event.key === 'Escape') {
			event.preventDefault();
			skip();
		}
	}

	function onResize(): void {
		setupCanvas();
	}

	async function runStaffReveal(token: number): Promise<void> {
		const start = performance.now();
		await new Promise<void>((resolve) => {
			const step = (now: number) => {
				if (token !== runToken) {
					resolve();
					return;
				}
				const t = Math.min(1, (now - start) / 1150);
				staffProgress = t;
				if (t < 1) requestAnimationFrame(step);
				else resolve();
			};
			requestAnimationFrame(step);
		});
	}

	async function runTimeline(token: number): Promise<void> {
		if (reducedMotion) {
			greetingCount = greetingTotal;
			if (!skipMusic) {
				staffVisible = true;
				staffProgress = 1;
				showThinking = true;
				thinkingCount = thinkingText.length;
				noteCount = NOTES.length;
			}
			await sleep(900);
			if (token !== runToken) return;
			startSiteMusic(900);
			leaving = true;
			await sleep(300);
			if (token === runToken) finish();
			return;
		}

		await sleep(360);
		for (let i = 1; i <= greetingTotal; i += 1) {
			if (token !== runToken) return;
			greetingCount = i;
			await sleep(200);
		}
		if (token !== runToken) return;
		await sleep(1000);
		for (let i = greetingTotal - 1; i >= 0; i -= 1) {
			if (token !== runToken) return;
			greetingCount = i;
			await sleep(150);
		}
		if (token !== runToken) return;
		await sleep(340);

		if (skipMusic) {
			setSiteMusicLevel(0, 0);
			startSiteMusic(0);
			setSiteMusicLevel(1, 180);
			await sleep(500);
			if (token !== runToken) return;
			await runRevealTransition(token);
			if (token !== runToken) return;
			leaving = true;
			await sleep(560);
			if (token === runToken) finish();
			return;
		}

		staffVisible = true;
		staffProgress = 0;
		await runStaffReveal(token);
		if (token !== runToken) return;
		await sleep(260);

		showThinking = true;
		thinkingCount = 0;
		for (let i = 1; i <= thinkingText.length; i += 1) {
			if (token !== runToken) return;
			thinkingCount = i;
			await sleep(310);
		}
		if (token !== runToken) return;
		await sleep(1250);
		for (let i = thinkingText.length - 1; i >= 0; i -= 1) {
			if (token !== runToken) return;
			thinkingCount = i;
			await sleep(180);
		}
		showThinking = false;
		if (token !== runToken) return;
		await sleep(400);

		setSiteMusicLevel(0, 0);
		startSiteMusic(0);
		for (let i = 0; i < NOTES.length; i += 1) {
			if (token !== runToken) return;
			noteCount = i + 1;
			setSiteMusicLevel((i + 1) / NOTES.length, 170);
			playIntroNote(NOTES[i]!.freq, i === NOTES.length - 1 ? 0.72 : 0.42);
			await sleep(i === NOTES.length - 1 ? 340 : 235);
		}
		if (token !== runToken) return;
		setSiteMusicLevel(1, 180);
		await sleep(650);
		if (token !== runToken) return;
		await runRevealTransition(token);
		if (token !== runToken) return;
		leaving = true;
		await sleep(560);
		if (token === runToken) finish();
	}

	onMount(() => {
		palette = readFieldPalette();
		try {
			sessionStorage.setItem(SITE_INTRO_KEY, '1');
		} catch {
			/* storage unavailable */
		}
		reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		document.documentElement.classList.add('site-intro-open');
		window.addEventListener('keydown', onKeydown);
		window.addEventListener('resize', onResize);

		requestAnimationFrame(() => {
			setupCanvas();
			raf = requestAnimationFrame(loop);
			const token = ++runToken;
			void runTimeline(token);
		});

		return () => {
			runToken += 1;
			if (raf) cancelAnimationFrame(raf);
			raf = 0;
			document.documentElement.classList.remove('site-intro-open');
			window.removeEventListener('keydown', onKeydown);
			window.removeEventListener('resize', onResize);
		};
	});
</script>

{#if visible}
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="site-intro"
		class:is-leaving={leaving}
		style={`--intro-ink:${palette.ink};--intro-live:${palette.live};--intro-text:${palette.text};`}
		onclick={skip}
		role="presentation"
	>
		<canvas class="intro-canvas" bind:this={canvasEl} aria-hidden="true"></canvas>
		<span class="sr-only">
			I am Adrián and welcome to my portfolio. Loading site with intro music.
		</span>
		<span class="intro-skip" aria-hidden="true">Click / Enter / Esc to skip</span>
		<span class="intro-credit" aria-hidden="true">Music: SoundHelix Song 1 — T. Schürger</span>
	</div>
{/if}

<style>
	:global(html.site-intro-open) {
		overflow: hidden !important;
	}

	.site-intro {
		position: fixed;
		inset: 0;
		z-index: 300;
		overflow: hidden;
		background: var(--intro-ink);
		color: var(--intro-text);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		cursor: default;
		opacity: 1;
		transition: opacity 560ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.site-intro.is-leaving {
		opacity: 0;
		pointer-events: none;
	}

	.intro-canvas {
		display: block;
		width: 100%;
		height: 100%;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.intro-skip,
	.intro-credit {
		position: absolute;
		left: 22px;
		z-index: 2;
		font-size: 8px;
		font-weight: 600;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: color-mix(in srgb, var(--intro-text) 42%, transparent);
		pointer-events: none;
	}

	.intro-skip {
		bottom: 32px;
	}

	.intro-credit {
		bottom: 16px;
		letter-spacing: 0.06em;
		opacity: 0.72;
	}

	@media (max-width: 640px) {
		.intro-skip,
		.intro-credit {
			left: 12px;
			font-size: 7px;
		}

		.intro-skip {
			bottom: 26px;
		}

		.intro-credit {
			bottom: 12px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.site-intro {
			transition-duration: 180ms;
		}
	}
</style>

<script lang="ts">
	import { CHAR_HEIGHT, textToPattern, type CharFieldPattern } from '$lib/design/char-grid';
	import { GRID_SIZE } from '$lib/design/grid';

	let {
		text = '',
		cell = GRID_SIZE,
		label,
		rows
	}: {
		text?: string;
		cell?: number;
		label?: string;
		rows?: string[];
	} = $props();

	function rowsToPattern(rows: string[]): CharFieldPattern {
		const cols = Math.max(1, ...rows.map((row) => row.length));
		const data = new Uint8Array(cols * rows.length);
		rows.forEach((row, r) => {
			for (let c = 0; c < cols; c += 1) {
				if (row[c] === '1') data[r * cols + c] = 1;
			}
		});
		return { cols, rows: rows.length, data };
	}

	type GlyphCell = { c: number; r: number };

	const lines = $derived(rows ? [rowsToPattern(rows)] : text.split('\n').map((line) => textToPattern(line)));
	const cols = $derived(Math.max(1, ...lines.map((line) => line.cols)));
	const totalRows = $derived(
		rows ? rows.length : lines.length * CHAR_HEIGHT + Math.max(0, lines.length - 1)
	);
	const cells = $derived.by(() => {
		const result: GlyphCell[] = [];
		lines.forEach((line, lineIndex) => {
			const rowOffset = lineIndex * (CHAR_HEIGHT + 1);
			for (let r = 0; r < line.rows; r += 1) {
				for (let c = 0; c < line.cols; c += 1) {
					if (!line.data[r * line.cols + c]) continue;
					result.push({ c, r: rowOffset + r });
				}
			}
		});
		return result;
	});
</script>

<svg
	class="field-glyph"
	viewBox={`0 0 ${cols * cell} ${totalRows * cell}`}
	width={cols * cell}
	height={totalRows * cell}
	role="img"
	aria-label={label ?? (text || 'Field glyph')}
>
	{#each cells as item (`${item.r}:${item.c}`)}
		<g transform={`translate(${item.c * cell} ${item.r * cell})`}>
			<rect width={cell + 0.35} height={cell + 0.35} fill="var(--field-live, #ff3b30)"></rect>
			<rect
				x={cell * 0.46}
				y={cell * 0.22}
				width={Math.max(1.5, cell * 0.08)}
				height={cell * 0.56}
				fill="var(--field-ink, #050508)"
			></rect>
			<rect
				x={cell * 0.22}
				y={cell * 0.46}
				width={cell * 0.56}
				height={Math.max(1.5, cell * 0.08)}
				fill="var(--field-ink, #050508)"
			></rect>
		</g>
	{/each}
</svg>

<style>
	.field-glyph {
		display: block;
		flex: 0 0 auto;
		max-width: 100%;
		height: auto;
		overflow: visible;
	}
</style>

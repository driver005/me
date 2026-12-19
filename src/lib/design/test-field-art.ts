import { CHAR_HEIGHT, textToPattern, type CharFieldPattern } from '$lib/works/char-grid';
import { FIELD_CELL, getAnchoredGridLayout, measureSharedGridAnchor } from '$lib/design/field-grid';

export type TestFieldIcon = {
	id: string;
	label: string;
	href: string;
	rows: string[];
};

export const TEST_NAME_LINES = ['Adrián', 'Fernández'];

/** Narrow-screen compact grid lettering (3 cells wide, 4 rows tall). */
export const MOBILE_GLYPHS: Record<string, string[]> = {
	A: ['0110', '1001', '1111', '1001'],
	D: ['1110', '1001', '1001', '1110'],
	R: ['1110', '1001', '1110', '1010'],
	I: ['1111', '0110', '0110', '1111'],
	N: ['1001', '1101', '1011', '1001']
};

export const COMPACT_NAME = 'ADRIAN';
export const COMPACT_LAST_NAME = 'FERNANDEZ';
export const COMPACT_GLYPHS: Record<string, string[]> = {
	A: ['010', '101', '111', '101'],
	D: ['110', '101', '101', '110'],
	R: ['110', '101', '110', '101'],
	I: ['111', '010', '010', '111'],
	N: ['101', '111', '111', '101'],
	F: ['111', '100', '110', '100'],
	E: ['111', '100', '110', '111'],
	Z: ['111', '001', '010', '111']
};

export const TEST_FIELD_ICONS: TestFieldIcon[] = [
	{
		id: 'work',
		label: 'Selected work',
		href: '/works',
		rows: [
			'0011100',
			'0010100',
			'1111111',
			'1000001',
			'1011101',
			'1000001',
			'1111111'
		]
	},
	{
		id: 'gallery',
		label: 'Notes',
		href: '/blog',
		rows: [
			'1111111',
			'1000001',
			'1001001',
			'1000001',
			'1001101',
			'1011111',
			'1111111'
		]
	},
	{
		id: 'canvas',
		label: 'Marks',
		href: '/marks',
		rows: [
			'0000000',
			'0110110',
			'1001001',
			'1001001',
			'1001001',
			'0110110',
			'0000000'
		]
	}
];

export function rowsToPattern(rows: string[]): CharFieldPattern {
	const cols = rows[0]?.length ?? 1;
	const data = new Uint8Array(cols * rows.length);
	rows.forEach((row, r) => {
		for (let c = 0; c < cols; c += 1) {
			if (row[c] === '1') data[r * cols + c] = 1;
		}
	});
	return { cols, rows: rows.length, data };
}

export const TEST_ICON_PATTERNS = TEST_FIELD_ICONS.map((icon) => ({
	...icon,
	pattern: rowsToPattern(icon.rows)
}));

export function computeTestCell(width: number, maxCols: number): number {
	const margin = width < 640 ? 18 : 4;
	const available = Math.max(120, width - margin * 2);
	return Math.max(4, Math.min(FIELD_CELL, Math.floor(available / Math.max(1, maxCols))));
}

export type TestIconPlacement = { col: number; row: number };

export function testIconPlacements(gridCols: number, gridRows: number): TestIconPlacement[] | null {
	const iconSize = 7;
	if (gridCols < iconSize + 2 || gridRows < iconSize + 2) return null;
	const marginY = gridRows >= 36 ? 2 : gridRows >= 20 ? 1 : 0;
	const marginX = gridCols >= 56 ? 2 : gridCols >= 16 ? 1 : 0;
	return [
		{ col: marginX, row: marginY },
		{ col: gridCols - marginX - iconSize, row: marginY },
		{ col: gridCols - marginX - iconSize, row: gridRows - marginY - iconSize }
	];
}

/** Grid cells that `/` paints as active plus fields, so transitions can leave them alive. */
export function testFieldKeepCells(width: number, height: number): Set<string> {
	const keep = new Set<string>();
	const patterns = TEST_NAME_LINES.map((line) => textToPattern(line));
	const maxCols = Math.max(...patterns.map((pattern) => pattern.cols));
	const cell = FIELD_CELL;
	const totalRows = patterns.length * CHAR_HEIGHT + (patterns.length - 1);
	const anchor = measureSharedGridAnchor();
	const layout = getAnchoredGridLayout(
		width,
		height,
		cell,
		anchor?.x ?? 0,
		anchor?.y ?? 0
	);
	const cols = layout.cols;
	const rows = layout.rows;
	const nameFits = maxCols * cell <= width && totalRows * cell <= height;
	const isMobile = width <= 760;
	const showIcons = nameFits || (!isMobile && width >= 900 && height >= 850);

	if (nameFits) {
		const originCol = Math.floor((cols - maxCols) / 2);
		const originRow = Math.floor((rows - totalRows) / 2);
		patterns.forEach((pattern, index) => {
			const lineCol = originCol + Math.floor((maxCols - pattern.cols) / 2);
			const lineRow = originRow + index * (CHAR_HEIGHT + 1);
			for (let r = 0; r < pattern.rows; r += 1) {
				for (let c = 0; c < pattern.cols; c += 1) {
					if (!pattern.data[r * pattern.cols + c]) continue;
					keep.add(`${lineCol + c},${lineRow + r}`);
				}
			}
		});
	} else {
		const addGlyph = (ch: string, col: number, row: number) => {
			const rows = COMPACT_GLYPHS[ch] ?? COMPACT_GLYPHS['?']!;
			rows.forEach((line, r) => {
				[...line].forEach((bit, c) => {
					if (bit === '1') keep.add(`${col + c},${row + r}`);
				});
			});
		};
		if (isMobile) {
			const letters = [...COMPACT_NAME].map((ch) => MOBILE_GLYPHS[ch] ?? MOBILE_GLYPHS['?'] ?? ['1111', '1001', '1001', '1111']);
			const startCol = Math.max(0, Math.floor((cols - 4) / 2));
			const total = letters.length * 4 + Math.max(0, letters.length - 1);
			let row = Math.max(0, Math.round((rows - total) / 2));
			letters.forEach((rowsForLetter) => {
				rowsForLetter.forEach((line, r) => {
					[...line].forEach((bit, c) => {
						if (bit === '1') keep.add(`${startCol + c},${row + r}`);
					});
				});
				row += rowsForLetter.length + 1;
			});
		} else {
			const fitsFullLastLine = width >= 15 * 3 * cell + 14 * cell + cell * 2;
			const lines = fitsFullLastLine
				? [COMPACT_NAME, COMPACT_LAST_NAME]
				: [COMPACT_NAME, COMPACT_LAST_NAME.slice(0, 4), COMPACT_LAST_NAME.slice(4)];
			const totalRows = lines.length * 4 + Math.max(0, lines.length - 1);
			const startRow = Math.max(0, Math.round((rows - totalRows) / 2));
			lines.forEach((line, lineIndex) => {
				const lineCols = line.length * 3 + Math.max(0, line.length - 1);
				const startCol = Math.max(0, Math.floor((cols - lineCols) / 2));
				let col = startCol;
				[...line].forEach((ch) => {
					addGlyph(ch, col, startRow + lineIndex * 5);
					col += 4;
				});
			});

		}

	}

	const placements = showIcons ? testIconPlacements(cols, rows) : null;
	if (placements) {
		TEST_ICON_PATTERNS.forEach((icon, index) => {
			const place = placements[index]!;
			for (let r = 0; r < icon.pattern.rows; r += 1) {
				for (let c = 0; c < icon.pattern.cols; c += 1) {
					if (!icon.pattern.data[r * icon.pattern.cols + c]) continue;
					keep.add(`${place.col + c},${place.row + r}`);
				}
			}
		});
	}
	return keep;
}

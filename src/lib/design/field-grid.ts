import { GRID_SIZE } from '$lib/design/grid';

// Canonical field-grid cell size shared by full-screen page fields (works, marks, test, transitions).
export const FIELD_CELL = GRID_SIZE;

export type FieldGridLayout = {
	cols: number;
	rows: number;
	offsetX: number;
	offsetY: number;
};

/** Center the field cells so partial viewport remainders are split evenly and every visible row/column is drawn. */
export function getFieldGridLayout(width: number, height: number, cell = GRID_SIZE): FieldGridLayout {
	const cols = Math.max(1, Math.ceil(width / cell));
	const rows = Math.max(1, Math.ceil(height / cell));
	return {
		cols,
		rows,
		offsetX: (width - cols * cell) / 2,
		offsetY: (height - rows * cell) / 2
	};
}


function positiveMod(value: number, divisor: number): number {
	return ((value % divisor) + divisor) % divisor;
}

/** Align a drawing/overlay to the same grid phase as the page's shared field anchor. */
export function getAnchoredGridLayout(
	width: number,
	height: number,
	cell: number,
	anchorX: number,
	anchorY: number
): FieldGridLayout {
	const phaseX = positiveMod(anchorX, cell);
	const phaseY = positiveMod(anchorY, cell);
	const offsetX = phaseX > 0 ? phaseX - cell : 0;
	const offsetY = phaseY > 0 ? phaseY - cell : 0;
	return {
		cols: Math.max(1, Math.ceil((width - offsetX) / cell)),
		rows: Math.max(1, Math.ceil((height - offsetY) / cell)),
		offsetX,
		offsetY
	};
}

/** Document-space position of the combined page's shared grid anchor. */
export function measureSharedGridAnchor(): { x: number; y: number } | null {
	if (typeof document === 'undefined') return null;
	const anchor = document.querySelector('.blog-inner');
	if (!anchor) return null;
	const rect = anchor.getBoundingClientRect();
	return { x: rect.left + window.scrollX, y: rect.top + window.scrollY };
}

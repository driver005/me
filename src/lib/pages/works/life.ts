export interface LifeGrid {
	cols: number;
	rows: number;
	cells: Uint8Array;
}

export interface LifeBitmap {
	cols: number;
	rows: number;
	rowsData: string[];
}

export interface LifeImagePattern {
	id: string;
	name: string;
	wide: LifeBitmap;
	tall: LifeBitmap;
}

export function createGrid(cols: number, rows: number): LifeGrid {
	return { cols, rows, cells: new Uint8Array(cols * rows) };
}

export function indexOf(grid: LifeGrid, x: number, y: number): number {
	return y * grid.cols + x;
}

export function isInside(grid: LifeGrid, x: number, y: number): boolean {
	return x >= 0 && x < grid.cols && y >= 0 && y < grid.rows;
}

export function countAlive(grid: LifeGrid): number {
	let alive = 0;
	for (let i = 0; i < grid.cells.length; i += 1) {
		alive += grid.cells[i];
	}
	return alive;
}

export function randomizeGrid(grid: LifeGrid, density = 0.22): void {
	for (let i = 0; i < grid.cells.length; i += 1) {
		grid.cells[i] = Math.random() < density ? 1 : 0;
	}
}

export function clearGrid(grid: LifeGrid): void {
	grid.cells.fill(0);
}

export function setCell(grid: LifeGrid, x: number, y: number, alive: 0 | 1): boolean {
	if (!isInside(grid, x, y)) return false;
	const idx = indexOf(grid, x, y);
	if (grid.cells[idx] === alive) return false;
	grid.cells[idx] = alive;
	return true;
}

export function resizeGrid(
	grid: LifeGrid,
	cols: number,
	rows: number
): LifeGrid {
	const next = createGrid(cols, rows);
	const copyCols = Math.min(grid.cols, cols);
	const copyRows = Math.min(grid.rows, rows);
	for (let y = 0; y < copyRows; y += 1) {
		for (let x = 0; x < copyCols; x += 1) {
			next.cells[y * cols + x] = grid.cells[y * grid.cols + x];
		}
	}
	return next;
}

export function stepLife(grid: LifeGrid): { changed: boolean; alive: number } {
	const { cols, rows, cells } = grid;
	const next = new Uint8Array(cells.length);
	let changed = false;
	let alive = 0;

	for (let y = 0; y < rows; y += 1) {
		for (let x = 0; x < cols; x += 1) {
			let neighbors = 0;
			for (let dy = -1; dy <= 1; dy += 1) {
				for (let dx = -1; dx <= 1; dx += 1) {
					if (dx === 0 && dy === 0) continue;
					// Toroidal field: edges wrap around.
					const nx = (x + dx + cols) % cols;
					const ny = (y + dy + rows) % rows;
					neighbors += cells[ny * cols + nx];
				}
			}
			const idx = y * cols + x;
			const current = cells[idx];
			const nextVal = current ? (neighbors === 2 || neighbors === 3 ? 1 : 0) : neighbors === 3 ? 1 : 0;
			next[idx] = nextVal;
			alive += nextVal;
			if (nextVal !== current) changed = true;
		}
	}

	grid.cells = next;
	return { changed, alive };
}

function pickBitmap(pattern: LifeImagePattern, cols: number, rows: number): LifeBitmap {
	const targetAspect = cols / rows;
	const wideAspect = pattern.wide.cols / pattern.wide.rows;
	const tallAspect = pattern.tall.cols / pattern.tall.rows;
	const wideDiff = Math.abs(Math.log(wideAspect / targetAspect));
	const tallDiff = Math.abs(Math.log(tallAspect / targetAspect));
	return wideDiff <= tallDiff ? pattern.wide : pattern.tall;
}

/**
 * Maps a compile-time generated bitmap onto the current field grid.
 * Only boolean cells are resampled here; source images are never decoded at runtime.
 */
export function patternToGrid(pattern: LifeImagePattern, cols: number, rows: number): LifeGrid {
	const bitmap = pickBitmap(pattern, cols, rows);
	const grid = createGrid(cols, rows);
	const scale = Math.max(cols / bitmap.cols, rows / bitmap.rows);
	const offsetX = (cols - bitmap.cols * scale) / 2;
	const offsetY = (rows - bitmap.rows * scale) / 2;

	for (let y = 0; y < rows; y += 1) {
		const sy = Math.floor((y + 0.5 - offsetY) / scale);
		if (sy < 0 || sy >= bitmap.rows) continue;
		const sourceRow = bitmap.rowsData[sy] ?? '';
		for (let x = 0; x < cols; x += 1) {
			const sx = Math.floor((x + 0.5 - offsetX) / scale);
			if (sx < 0 || sx >= bitmap.cols) continue;
			if (sourceRow.charAt(sx) === '1') grid.cells[y * cols + x] = 1;
		}
	}
	return grid;
}

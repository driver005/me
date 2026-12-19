export interface GridPoint {
	x: number;
	y: number;
}

function keyOf(point: GridPoint): string {
	return `${point.x},${point.y}`;
}

/**
 * Finds the shortest grid path from start to the apple/goal using BFS.
 * Returns [start, ..., goal] or [] when no route is available.
 * `blocked` cells (snake body, etc.) are avoided except for the start/goal cells.
 */
export function findOptimalPath(
	start: GridPoint,
	goal: GridPoint,
	blocked: Iterable<string>,
	cols: number,
	rows: number
): GridPoint[] {
	if (start.x === goal.x && start.y === goal.y) return [{ ...start }];
	const blockedSet = new Set(blocked);
	blockedSet.delete(keyOf(start));
	blockedSet.delete(keyOf(goal));

	const queue: GridPoint[] = [{ ...start }];
	const previous = new Map<string, string | null>();
	previous.set(keyOf(start), null);
	const directions: Array<[number, number]> = [
		[1, 0],
		[-1, 0],
		[0, 1],
		[0, -1]
	];

	let head = 0;
	while (head < queue.length) {
		const current = queue[head]!;
		head += 1;
		if (current.x === goal.x && current.y === goal.y) {
			const path: GridPoint[] = [];
			let cursor: string | null = keyOf(current);
			while (cursor) {
				const [x, y] = cursor.split(',').map(Number);
				path.push({ x: x!, y: y! });
				cursor = previous.get(cursor) ?? null;
			}
			return path.reverse();
		}
		for (const [dx, dy] of directions) {
			const nx = current.x + dx;
			const ny = current.y + dy;
			if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
			const key = `${nx},${ny}`;
			if (previous.has(key) || blockedSet.has(key)) continue;
			previous.set(key, keyOf(current));
			queue.push({ x: nx, y: ny });
		}
	}
	return [];
}

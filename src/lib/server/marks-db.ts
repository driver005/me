import { randomInt } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
	MARK_CELLS,
	MARK_FIELD_CELL,
	MARK_MIN_DISTANCE,
	type PublicMark
} from '$lib/marks/types';

interface MarkRow {
	id: number;
	name: string;
	note: string;
	cells: string;
	created_at: string;
	x: number;
	y: number;
}

interface MarksDb {
	db: DatabaseSync;
	insert: ReturnType<DatabaseSync['prepare']>;
	list: ReturnType<DatabaseSync['prepare']>;
	positions: ReturnType<DatabaseSync['prepare']>;
	count: ReturnType<DatabaseSync['prepare']>;
	blockedInsert: ReturnType<DatabaseSync['prepare']>;
}

declare global {
	// eslint-disable-next-line no-var
	var __marksDb: MarksDb | undefined;
}

function openDb(): MarksDb {
	const file = process.env.MARKS_DB_PATH || path.join(process.cwd(), 'data', 'marks.sqlite');
	mkdirSync(path.dirname(file), { recursive: true });
	const db = new DatabaseSync(file);
	db.exec('PRAGMA journal_mode = WAL;');
	db.exec(`
		CREATE TABLE IF NOT EXISTS blocked_marks (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			created_at TEXT NOT NULL,
			ip TEXT NOT NULL,
			user_agent TEXT NOT NULL,
			name TEXT NOT NULL,
			email TEXT NOT NULL,
			note TEXT NOT NULL,
			cells TEXT NOT NULL,
			category TEXT NOT NULL,
			reason TEXT NOT NULL
		);
	`);

	db.exec(`
		CREATE TABLE IF NOT EXISTS marks (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			name TEXT NOT NULL,
			email TEXT NOT NULL,
			note TEXT NOT NULL DEFAULT '',
			cells TEXT NOT NULL,
			created_at TEXT NOT NULL,
			x REAL NOT NULL DEFAULT 0,
			y REAL NOT NULL DEFAULT 0
		);
	`);
	return {
		db,
		insert: db.prepare(
			'INSERT INTO marks (name, email, note, cells, created_at, x, y) VALUES (?, ?, ?, ?, ?, ?, ?)'
		),
		list: db.prepare(
			'SELECT id, name, note, cells, created_at, x, y FROM marks ORDER BY id ASC LIMIT ?'
		),
		positions: db.prepare('SELECT x, y FROM marks'),
		count: db.prepare('SELECT COUNT(*) AS total FROM marks'),
		blockedInsert: db.prepare(
			'INSERT INTO blocked_marks (created_at, ip, user_agent, name, email, note, cells, category, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
		)
	};
}

function getDb(): MarksDb {
	if (!globalThis.__marksDb) globalThis.__marksDb = openDb();
	return globalThis.__marksDb;
}

function parseCells(raw: string): number[] {
	try {
		const value = JSON.parse(raw);
		if (!Array.isArray(value)) return [];
		return value.filter(
			(cell): cell is number =>
				typeof cell === 'number' && Number.isInteger(cell) && cell >= 0 && cell < MARK_CELLS
		);
	} catch {
		return [];
	}
}

function toPublic(row: MarkRow): PublicMark {
	return {
		id: Number(row.id),
		name: row.name,
		note: row.note,
		cells: parseCells(row.cells),
		createdAt: row.created_at,
		x: Number(row.x),
		y: Number(row.y)
	};
}

function randomFieldPosition(existing: Array<{ x: number; y: number }>): { x: number; y: number } {
	// Scatter marks randomly with no lattice/spiral pattern, growing the field area with count.
	const count = existing.length;
	const span = Math.max(8, Math.ceil((900 + 420 * Math.sqrt(count + 1)) / MARK_FIELD_CELL));
	let candidate = { x: 0, y: 0 };
	for (let attempt = 0; attempt < 160; attempt += 1) {
		const gx = randomInt(0, span * 2 + 1) - span;
		const gy = randomInt(0, span * 2 + 1) - span;
		candidate = { x: gx * MARK_FIELD_CELL, y: gy * MARK_FIELD_CELL };
		const clear = existing.every(
			(point) => Math.hypot(point.x - candidate.x, point.y - candidate.y) >= MARK_MIN_DISTANCE
		);
		if (clear) return candidate;
	}
	return candidate;
}

export function listMarks(limit = 2000): { marks: PublicMark[]; total: number } {
	const store = getDb();
	const totalRow = store.count.get() as { total: number } | undefined;
	const rows = store.list.all(Math.max(1, Math.min(5000, limit))) as unknown as MarkRow[];
	return {
		marks: rows.map(toPublic),
		total: Number(totalRow?.total ?? rows.length)
	};
}

export function createMark(input: {
	name: string;
	email: string;
	note: string;
	cells: number[];
}): PublicMark {
	const store = getDb();
	const createdAt = new Date().toISOString();
	const cells = [...new Set(input.cells)].sort((a, b) => a - b);
	const existing = store.positions.all() as unknown as Array<{ x: number; y: number }>;
	const { x, y } = randomFieldPosition(existing);
	const info = store.insert.run(
		input.name,
		input.email,
		input.note,
		JSON.stringify(cells),
		createdAt,
		x,
		y
	);
	const id = Number(info.lastInsertRowid);
	return {
		id,
		name: input.name,
		note: input.note,
		cells,
		createdAt,
		x,
		y
	};
}

export function recordBlockedMark(input: {
	ip: string;
	userAgent: string;
	name: string;
	email: string;
	note: string;
	cells: number[];
	category: string;
	reason: string;
}): void {
	try {
		getDb().blockedInsert.run(
			new Date().toISOString(),
			input.ip,
			input.userAgent.slice(0, 400),
			input.name.slice(0, 120),
			input.email.slice(0, 160),
			input.note.slice(0, 400),
			JSON.stringify(input.cells),
			input.category,
			input.reason
		);
	} catch {
		// Never let the audit log block the error response.
	}
}

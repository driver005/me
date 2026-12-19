export const MARK_GRID = 16;
export const MARK_CELLS = MARK_GRID * MARK_GRID;
export const MARK_MAX_ACTIVE = 128;
import { FIELD_CELL } from '$lib/design/field-grid';

export const MARK_FIELD_CELL = FIELD_CELL;
export const MARK_WORLD_SIZE = MARK_GRID * MARK_FIELD_CELL;
export const MARK_MIN_DISTANCE = 720;

export interface PublicMark {
	id: number;
	name: string;
	note: string;
	cells: number[];
	createdAt: string;
	x: number;
	y: number;
}

export interface MarkSubmitInput {
	name: string;
	email: string;
	note: string;
	cells: number[];
	website?: string;
}

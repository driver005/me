import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { MARK_CELLS, MARK_MAX_ACTIVE } from '$lib/marks/types';
import { createMark, listMarks, recordBlockedMark } from '$lib/server/marks-db';
import { checkMarkText, detectSwastika } from '$lib/marks/filter';
import { isValidEmail, normalizeEmail } from '$lib/marks/validation';
import { notifyMark } from '$lib/server/notify-mark';

const rateBucket = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_POSTS = 20;

function clientKey(request: Request): string {
	const forwarded = request.headers.get('x-forwarded-for');
	if (forwarded) return forwarded.split(',')[0]!.trim();
	return request.headers.get('x-real-ip') || 'local';
}

function rateLimited(key: string): boolean {
	const now = Date.now();
	const recent = (rateBucket.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
	if (recent.length >= MAX_POSTS) {
		rateBucket.set(key, recent);
		return true;
	}
	recent.push(now);
	rateBucket.set(key, recent);
	return false;
}

export const GET: RequestHandler = () => {
	const { marks, total } = listMarks();
	return json(
		{ marks, total },
		{ headers: { 'cache-control': 'no-store' } }
	);
};

export const POST: RequestHandler = async ({ request }) => {
	if (rateLimited(clientKey(request))) {
		return json({ error: 'Too many marks from this connection. Try again later.' }, { status: 429 });
	}

	let body: Record<string, unknown>;
	try {
		body = (await request.json()) as Record<string, unknown>;
	} catch {
		return json({ error: 'Invalid request body.' }, { status: 400 });
	}

	if (typeof body.website === 'string' && body.website.trim().length > 0) {
		return json({ error: 'Could not save that mark.' }, { status: 400 });
	}

	const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
	if (name.length < 1 || name.length > 40) {
		return json({ error: 'Name must be 1–40 characters.', field: 'name' }, { status: 400 });
	}

	const email = typeof body.email === 'string' ? normalizeEmail(body.email) : '';
	const note = typeof body.note === 'string' ? body.note.trim() : '';
	if (note.length > 180) {
		return json({ error: 'Note must be 180 characters or fewer.', field: 'note' }, { status: 400 });
	}

	const rawCells = Array.isArray(body.cells) ? body.cells : [];
	const cells = [
		...new Set(
			rawCells.filter(
				(cell): cell is number =>
					typeof cell === 'number' &&
					Number.isInteger(cell) &&
					cell >= 0 &&
					cell < MARK_CELLS
			)
		)
	];
	if (cells.length < 1) {
		return json({ error: 'Draw at least one cell on the grid.', field: 'cells' }, { status: 400 });
	}
	if (cells.length > MARK_MAX_ACTIVE) {
		return json(
			{ error: `Keep the mark to ${MARK_MAX_ACTIVE} cells or fewer.`, field: 'cells' },
			{ status: 400 }
		);
	}

	const ip = clientKey(request);
	const userAgent = request.headers.get('user-agent') ?? '';
	const textCheck = checkMarkText(name, note);
	if (!textCheck.ok) {
		recordBlockedMark({
			ip,
			userAgent,
			name,
			email,
			note,
			cells,
			category: textCheck.category ?? 'profanity',
			reason: textCheck.reason ?? 'banned text'
		});
		return json(
			{
				error:
					textCheck.category === 'nazi'
						? 'Nazi symbols, hate speech and extremist wording are not allowed. This attempt was logged and will be reported to the police.'
						: `${textCheck.reason ?? 'Please remove banned words.'} This attempt was logged.`,
				category: textCheck.category,
				field: textCheck.field
			},
			{ status: 400 }
		);
	}
	if (detectSwastika(cells)) {
		recordBlockedMark({
			ip,
			userAgent,
			name,
			email,
			note,
			cells,
			category: 'nazi',
			reason: 'swastika mark pattern'
		});
		return json(
			{
				error:
					'Nazi symbols are not allowed. This swastika mark was logged and will be reported to the police.',
				category: 'nazi',
				field: 'cells'
			},
			{ status: 400 }
		);
	}

	if (!isValidEmail(email)) {
		return json(
			{
				error:
					'Enter a valid email address (for example name@domain.com). It is required so abuse can be reported.',
				field: 'email'
			},
			{ status: 400 }
		);
	}

	const mark = createMark({ name, email, note, cells });
	let notified = false;
	try {
		notified = await Promise.race([
			notifyMark({ ...mark, email }),
			new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 3500))
		]);
	} catch {
		notified = false;
	}

	return json({ mark, notified }, { status: 201, headers: { 'cache-control': 'no-store' } });
};

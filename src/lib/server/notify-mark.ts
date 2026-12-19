import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { PublicMark } from '$lib/marks/types';

interface NotifyMark extends PublicMark {
	email: string;
}

function escapeText(value: string): string {
	return value.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function notifyMark(mark: NotifyMark): Promise<boolean> {
	const to = process.env.MARKS_NOTIFY_EMAIL || 'contact@a42n.com';
	const subject = `New mark #${mark.id} from ${escapeText(mark.name)}`;
	const text = [
		`New guestbook mark #${mark.id}`,
		`Name: ${escapeText(mark.name)}`,
		`Email: ${escapeText(mark.email)}`,
		`Note: ${escapeText(mark.note) || '(none)'}`,
		`Active cells: ${mark.cells.length}`,
		`Created: ${mark.createdAt}`,
		`Canvas position: ${mark.x}, ${mark.y}`
	].join('\n');

	const resendKey = process.env.RESEND_API_KEY;
	if (resendKey) {
		try {
			const response = await fetch('https://api.resend.com/emails', {
				method: 'POST',
				headers: {
					Authorization: `Bearer ${resendKey}`,
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					from: process.env.MARKS_FROM_EMAIL || 'Marks <onboarding@resend.dev>',
					to: [to],
					reply_to: mark.email,
					subject,
					text
				})
			});
			if (response.ok) return true;
		} catch {
			// fall through to durable local outbox
		}
	}

	const webhook = process.env.MARKS_WEBHOOK_URL;
	if (webhook) {
		try {
			const response = await fetch(webhook, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ to, subject, text, mark: { ...mark, email: mark.email } })
			});
			if (response.ok) return true;
		} catch {
			// fall through to durable local outbox
		}
	}

	try {
		const dataDir = path.dirname(
			process.env.MARKS_DB_PATH || path.join(process.cwd(), 'data', 'marks.sqlite')
		);
		await mkdir(dataDir, { recursive: true });
		await appendFile(
			path.join(dataDir, 'mark-notifications.jsonl'),
			`${JSON.stringify({ to, subject, text, mark, queuedAt: new Date().toISOString() })}\n`,
			'utf8'
		);
	} catch {
		// saving the mark itself must not fail because the notice could not be queued
	}
	return false;
}

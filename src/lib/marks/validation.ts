export const EMAIL_MAX = 120;

export function normalizeEmail(value: string): string {
	return value.trim().toLowerCase();
}

/**
 * Strict practical email syntax validation used before submitting and again on the server.
 * Checks local part, domain labels and a real alphabetic TLD; does not perform DNS delivery.
 */
export function isValidEmail(value: string): boolean {
	const email = normalizeEmail(value);
	if (email.length < 6 || email.length > EMAIL_MAX) return false;
	if (/\s/.test(email)) return false;
	const at = email.lastIndexOf('@');
	if (at <= 0 || at !== email.indexOf('@')) return false;
	const local = email.slice(0, at);
	const domain = email.slice(at + 1);
	if (local.length < 1 || local.length > 64) return false;
	if (domain.length < 4 || domain.length > 253) return false;
	if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)) return false;
	if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
	const labels = domain.split('.');
	if (labels.length < 2) return false;
	for (const label of labels) {
		if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) return false;
	}
	const tld = labels[labels.length - 1] ?? '';
	return /^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,58})$/.test(tld);
}

import { redirect } from '@sveltejs/kit';

export const prerender = true;

export function load(): never {
	throw redirect(308, '/');
}

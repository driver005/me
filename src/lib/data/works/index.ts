import { m } from '$lib/paraglide/messages.js';
import type { WorkItem } from '../types/works';

export type { WorkItem } from '../types/works';

export const works: WorkItem[] = [
	{
		id: 1,
		title: 'teclab',
		client: m['work_items.client_org'](),
		year: '2025',
		category: m['work_items.category_teclab'](),
		img: m['assets.work_preview_teclab'](),
		href: m['links.work_teclab']()
	},
	{
		id: 2,
		title: 'hhmodle',
		client: m['work_items.client_personal'](),
		year: '2026',
		category: m['work_items.category_hhmodle'](),
		img: m['assets.work_preview_hhmodle'](),
		href: m['links.work_hhmodle']()
	},
	{
		id: 3,
		title: 'congelado',
		client: m['work_items.client_personal'](),
		year: '2026',
		category: m['work_items.category_congelado'](),
		img: m['assets.work_preview_congelado'](),
		href: m['links.work_congelado']()
	},
	{
		id: 4,
		title: 'blog',
		client: m['work_items.client_personal'](),
		year: '2025',
		category: m['work_items.category_blog'](),
		img: m['assets.work_preview_blog'](),
		href: m['links.work_blog']()
	},
	{
		id: 5,
		title: 'me',
		client: m['work_items.client_personal'](),
		year: '2026',
		category: m['work_items.category_me'](),
		img: m['assets.work_preview_me'](),
		href: m['links.work_me']()
	},
	{
		id: 6,
		title: 'fuzzyboard',
		client: m['work_items.client_personal'](),
		year: '2026',
		category: m['work_items.category_fuzzyboard'](),
		img: m['assets.work_preview_fuzzyboard'](),
		href: m['links.work_fuzzyboard']()
	}
];

export const WORK_NAMES = [
	'..(back)',
	'Teclab',
	'HHmodle',
	'Congelado',
	'Blog',
	'Me',
	'Fuzzyboard'
];

export type WorkName = (typeof WORK_NAMES)[number];

export const WORK_DISPLAY_NAMES: Record<string, string> = {
	teclab: 'Teclab',
	hhmodle: 'HHmodle',
	congelado: 'Congelado',
	blog: 'Blog',
	me: 'Me',
	fuzzyboard: 'Fuzzyboard'
};

export const WORK_CARD_NOTES: Record<string, string> = {
	teclab: 'Club site with a 3D layer: schedules, rooms and membership.',
	hhmodle: 'Modeling playground for geometry, light and shader tricks.',
	congelado: 'Frozen-treat experiment with a hand-drawn interface.',
	blog: 'Notes on C++, graphics and small tools.',
	me: 'Interactive portfolio worlds built from code.',
	fuzzyboard: 'A fuzzy little board for collecting ideas.'
};

export const WORK_GLYPH_COLORS = ['#7e7eff', '#f894c0', '#ffd56b', '#35c2ff', '#ff8e6e', '#b7e36b'];

export function workDisplayName(slug: string): string {
	return WORK_DISPLAY_NAMES[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1);
}

export function workGlyphColor(index: number): string {
	return WORK_GLYPH_COLORS[((index % WORK_GLYPH_COLORS.length) + WORK_GLYPH_COLORS.length) % WORK_GLYPH_COLORS.length];
}

export { WORK_PATTERNS } from './patterns';

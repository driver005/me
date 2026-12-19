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

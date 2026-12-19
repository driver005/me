import type { TestFieldIcon } from '../types/home';

export const TEST_NAME_LINES = ['Adrián', 'Fernández'];

/** Narrow-screen compact grid lettering (3 cells wide, 4 rows tall). */
export const MOBILE_GLYPHS: Record<string, string[]> = {
	A: ['0110', '1001', '1111', '1001'],
	D: ['1110', '1001', '1001', '1110'],
	R: ['1110', '1001', '1110', '1010'],
	I: ['1111', '0110', '0110', '1111'],
	N: ['1001', '1101', '1011', '1001']
};

export const COMPACT_NAME = 'ADRIAN';
export const COMPACT_LAST_NAME = 'FERNANDEZ';
export const COMPACT_GLYPHS: Record<string, string[]> = {
	A: ['010', '101', '111', '101'],
	D: ['110', '101', '101', '110'],
	R: ['110', '101', '110', '101'],
	I: ['111', '010', '010', '111'],
	N: ['101', '111', '111', '101'],
	F: ['111', '100', '110', '100'],
	E: ['111', '100', '110', '111'],
	Z: ['111', '001', '010', '111']
};

export const TEST_FIELD_ICONS: TestFieldIcon[] = [
	{
		id: 'work',
		label: 'Selected work',
		href: '/works',
		rows: [
			'0011100',
			'0010100',
			'1111111',
			'1000001',
			'1011101',
			'1000001',
			'1111111'
		]
	},
	{
		id: 'gallery',
		label: 'Notes',
		href: '/blog',
		rows: [
			'1111111',
			'1000001',
			'1001001',
			'1000001',
			'1001101',
			'1011111',
			'1111111'
		]
	},

];

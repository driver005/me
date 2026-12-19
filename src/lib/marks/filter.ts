import { MARK_GRID } from '$lib/marks/types';

export type FilterCategory = 'nazi' | 'profanity';

export interface FilterMatch {
	ok: boolean;
	category?: FilterCategory;
	field?: 'name' | 'note';
	reason?: string;
}

const HOMOGLYPHS: Record<string, string> = {
	а: 'a',
	в: 'b',
	е: 'e',
	к: 'k',
	м: 'm',
	н: 'h',
	о: 'o',
	р: 'p',
	с: 'c',
	т: 't',
	у: 'y',
	х: 'x',
	і: 'i',
	ј: 'j',
	ѕ: 's',
	ԁ: 'd',
	ӏ: 'l',
	α: 'a',
	β: 'b',
	ε: 'e',
	η: 'n',
	ι: 'i',
	κ: 'k',
	ο: 'o',
	ρ: 'p',
	τ: 't',
	υ: 'u',
	χ: 'x'
};

const LEET: Record<string, string> = {
	'0': 'o',
	'1': 'i',
	'2': 'z',
	'3': 'e',
	'4': 'a',
	'5': 's',
	'6': 'g',
	'7': 't',
	'8': 'b',
	'9': 'g',
	'@': 'a',
	$: 's',
	'!': 'i',
	'|': 'i'
};

function escapeRegex(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function baseNormalize(value: string): string {
	let text = value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
	text = text.replace(/ß/g, 'ss');
	text = text.replace(/[а-яёα-ω]/g, (char) => HOMOGLYPHS[char] ?? char);
	// Strip common obfuscation marks inside words, then turn other punctuation into spaces.
	text = text.replace(/[*_~]+/g, '');
	return text.replace(/[^a-z0-9@$!|]+/g, ' ').trim().replace(/\s+/g, ' ');
}

function leetNormalize(value: string): string {
	return value.replace(/[0123456789@$!|]/g, (char) => LEET[char] ?? char);
}

function spaced(term: string, suffix = ''): RegExp {
	const parts = term
		.trim()
		.split(/\s+/)
		.map((word) =>
			[...word]
				.map((char) => escapeRegex(char))
				.join('[\\s]*')
		)
		.join('[\\s]+');
	return new RegExp(`(?:^|[^a-z0-9])${parts}${suffix}(?:$|[^a-z0-9])`, 'i');
}

// Nazi, hate and extremist terms. Each entry is [plain term, optional suffix regex].
const NAZI_TERMS: Array<[string, string?]> = [
	['nazi', '(?:s|sm|st|en|i|sche|schen)?'],
	['nationalsozialist', '(?:en|isch|ische|ischer|isches|innen)?'],
	['nsdap'],
	['hitler', '(?:s|jugend)?'],
	['fuhrer', '(?:s)?'],
	['goebbels'],
	['goering'],
	['goring'],
	['himmler'],
	['heydrich'],
	['eichmann'],
	['mengele'],
	['gestapo'],
	['hakenkreuz', '(?:es)?'],
	['swastika', '(?:s)?'],
	['sieg heil'],
	['heil hitler'],
	['heil', '(?:s)?'],
	['judensau'],
	['weisse macht'],
	['white power'],
	['white pride'],
	['white genocide'],
	['blood and honour'],
	['blood and honor'],
	['aryan brotherhood'],
	['aryan nation'],
	['aryan race'],
	['stormfront'],
	['atomwaffen'],
	['combat 18'],
	['ku klux klan'],
	['kkk'],
	['14 words'],
	['holocaust denial'],
	['holocaust denier'],
	['holocaust never happened'],
	['holocaust is a lie']
];

const NAZI_NUMERIC = [
	/(?:^|[^a-z0-9])1488(?:$|[^a-z0-9])/i,
	/(?:^|[^a-z0-9])14\s*88(?:$|[^a-z0-9])/i
];

// Common English and German profanity / slurs. Kept to clear terms to limit false positives.
const PROFANITY_TERMS: Array<[string, string?]> = [
	['fuck', '(?:s|ed|er|ers|ing|in|wit)?'],
	['fck', '(?:s|ed|er|ers|ing|in)?'],
	['motherfuck', '(?:er|ers|ing|in)?'],
	['shit', '(?:s|ty|ting|head|heads)?'],
	['bullshit'],
	['bitch', '(?:es|y|ing|ass)?'],
	['bastard', 's?'],
	['asshole', 's?'],
	['dickhead', 's?'],
	['cunt', 's?'],
	['pussy', 's?'],
	['whore', 's?'],
	['slut', 's?'],
	['douchebag', 's?'],
	['nigger', 's?'],
	['nigga', 's?'],
	['niggers', ''],
	['niggas', ''],
	['faggot', 's?'],
	['fagot', 's?'],
	['kike', 's?'],
	['chink', 's?'],
	['spic', 's?'],
	['wetback', 's?'],
	['tranny', '|ies'],
	['dyke', 's?'],
	['coon', 's?'],
	['raghead', 's?'],
	['towelhead', 's?'],
	['gook', 's?'],
	['retard', '(?:s|ed)?'],
	['scheisse', '(?:n)?'],
	['scheiss', '(?:en)?'],
	['fotze', 'n?'],
	['hurensohn', 's?'],
	['wichser', 's?'],
	['arschloch', 's?'],
	['schwuchtel', 'n?'],
	['kanake', 'n?'],
	['zigeuner', 'n?']
];

const NAZI_PATTERNS: RegExp[] = [
	...NAZI_TERMS.map(([term, suffix]) => spaced(term, suffix ?? '')),
	...NAZI_NUMERIC
];
const PROFANITY_PATTERNS: RegExp[] = PROFANITY_TERMS.map(([term, suffix]) =>
	spaced(term, suffix ?? '')
);

function findMatch(value: string, patterns: RegExp[]): string | null {
	const raw = baseNormalize(value);
	if (!raw) return null;
	const forms = [raw, leetNormalize(raw)];
	for (const pattern of patterns) {
		for (const form of forms) {
			if (pattern.test(form)) return pattern.source;
		}
	}
	return null;
}

export function checkMarkText(name: string, note: string): FilterMatch {
	const nameNazi = findMatch(name, NAZI_PATTERNS);
	if (nameNazi) {
		return {
			ok: false,
			category: 'nazi',
			field: 'name',
			reason: 'Nazi or extremist wording is prohibited.'
		};
	}
	const noteNazi = findMatch(note, NAZI_PATTERNS);
	if (noteNazi) {
		return {
			ok: false,
			category: 'nazi',
			field: 'note',
			reason: 'Nazi or extremist wording is prohibited.'
		};
	}
	const nameBad = findMatch(name, PROFANITY_PATTERNS);
	if (nameBad) {
		return {
			ok: false,
			category: 'profanity',
			field: 'name',
			reason: 'Please remove banned words from the name.'
		};
	}
	const noteBad = findMatch(note, PROFANITY_PATTERNS);
	if (noteBad) {
		return {
			ok: false,
			category: 'profanity',
			field: 'note',
			reason: 'Please remove banned words from the note.'
		};
	}
	return { ok: true };
}

// Canonical 5x5 hooked-cross / swastika template.
const BASE_SWASTIKA = [
	'11111',
	'00001',
	'01111',
	'10000',
	'11111'
];

type Matrix = number[][];

function toMatrix(rows: string[]): Matrix {
	return rows.map((row) => [...row].map((char) => (char === '1' ? 1 : 0)));
}

function rotate(matrix: Matrix): Matrix {
	const size = matrix.length;
	return Array.from({ length: size }, (_, r) =>
		Array.from({ length: size }, (_, c) => matrix[size - 1 - c]?.[r] ?? 0)
	);
}

function mirror(matrix: Matrix): Matrix {
	return matrix.map((row) => [...row].reverse());
}

function scaleMatrix(matrix: Matrix, size: number): Matrix {
	const src = matrix.length;
	return Array.from({ length: size }, (_, r) =>
		Array.from({ length: size }, (_, c) => {
			const sr = Math.min(src - 1, Math.floor((r * src) / size));
			const sc = Math.min(src - 1, Math.floor((c * src) / size));
			return matrix[sr]?.[sc] ?? 0;
		})
	);
}

function buildTemplates(): Array<{ size: number; cells: Array<[number, number]> }> {
	const base = toMatrix(BASE_SWASTIKA);
	const variants: Matrix[] = [];
	let current = base;
	for (let i = 0; i < 4; i += 1) {
		variants.push(current);
		variants.push(mirror(current));
		current = rotate(current);
	}
	const unique = new Map<string, Matrix>();
	for (const variant of variants) {
		unique.set(variant.flat().join(''), variant);
	}
	const templates: Array<{ size: number; cells: Array<[number, number]> }> = [];
	for (const size of [5, 6, 7]) {
		for (const variant of unique.values()) {
			const scaled = scaleMatrix(variant, size);
			const cells: Array<[number, number]> = [];
			for (let r = 0; r < size; r += 1) {
				for (let c = 0; c < size; c += 1) {
					if (scaled[r]?.[c]) cells.push([r, c]);
				}
			}
			templates.push({ size, cells });
		}
	}
	return templates;
}

const SWASTIKA_TEMPLATES = buildTemplates();

export function detectSwastika(cells: number[]): boolean {
	if (cells.length < 10) return false;
	const grid = new Uint8Array(MARK_GRID * MARK_GRID);
	for (const index of cells) {
		if (Number.isInteger(index) && index >= 0 && index < grid.length) grid[index] = 1;
	}

	for (const template of SWASTIKA_TEMPLATES) {
		const size = template.size;
		const need = template.cells.length;
		for (let oy = 0; oy <= MARK_GRID - size; oy += 1) {
			for (let ox = 0; ox <= MARK_GRID - size; ox += 1) {
				let matched = 0;
				for (const [r, c] of template.cells) {
					if (grid[(oy + r) * MARK_GRID + (ox + c)]) matched += 1;
				}
				if (matched / need < 0.92) continue;
				let totalInBox = 0;
				for (let r = 0; r < size; r += 1) {
					for (let c = 0; c < size; c += 1) {
						if (grid[(oy + r) * MARK_GRID + (ox + c)]) totalInBox += 1;
					}
				}
				if (totalInBox <= Math.ceil(need * 1.65) + 2) return true;
			}
		}
	}
	return false;
}

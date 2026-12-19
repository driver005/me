export interface FieldPalette {
	isLight: boolean;
	ink: string;
	live: string;
	text: string;
}

const LIGHT_BG = '#f7f5ee';
const DARK_BG = '#050508';
const WHITE_LIVE = '#ff3b30';
const DARK_LIVE = '#ff3b30';
const DARK_TEXT = '#f7f5ee';
const LIGHT_TEXT = '#050508';

export function readFieldPalette(): FieldPalette {
	let isLight = true;
	if (typeof window !== 'undefined') {
		const stored = window.localStorage.getItem('life-theme');
		if (stored === 'light' || stored === 'dark') {
			isLight = stored === 'light';
		} else if (document.documentElement.classList.contains('dark')) {
			isLight = false;
		} else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
			isLight = false;
		}
	} else {
		isLight = false;
	}
	return {
		isLight,
		ink: isLight ? LIGHT_BG : DARK_BG,
		live: isLight ? WHITE_LIVE : DARK_LIVE,
		text: isLight ? LIGHT_TEXT : DARK_TEXT
	};
}

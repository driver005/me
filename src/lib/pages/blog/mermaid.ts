let loadPromise: Promise<typeof import('mermaid').default> | null = null;
let initializedTheme: 'light' | 'dark' | null = null;
let renderSequence = 0;
let queue: Promise<unknown> = Promise.resolve();

function isLightTheme(): boolean {
	if (typeof window === 'undefined') return false;
	return window.matchMedia('(prefers-color-scheme: light)').matches;
}

async function getMermaid(theme: 'light' | 'dark') {
	if (!loadPromise) loadPromise = import('mermaid').then((mod) => mod.default);
	const mermaid = await loadPromise;
	if (initializedTheme !== theme) {
		const light = theme === 'light';
		mermaid.initialize({
			startOnLoad: false,
			securityLevel: 'strict',
			theme: 'base',
			fontFamily: "'JetBrains Mono', ui-monospace, monospace",
			themeVariables: light
				? {
						darkMode: false,
						background: '#f7f5ee',
						mainBkg: '#e9e6dc',
						primaryColor: '#f7f5ee',
						primaryTextColor: '#050508',
						primaryBorderColor: '#050508',
						lineColor: '#050508',
						secondaryColor: '#e9e6dc',
						tertiaryColor: '#fffdf7',
						textColor: '#050508',
						edgeLabelBackground: '#f7f5ee',
						clusterBkg: '#f7f5ee',
						clusterBorder: '#050508',
						actorBkg: '#e9e6dc',
						actorBorder: '#050508',
						actorTextColor: '#050508',
						noteBkgColor: '#e9e6dc',
						noteTextColor: '#050508',
						noteBorderColor: '#050508',
						fontFamily: "'JetBrains Mono', ui-monospace, monospace",
						fontSize: '12px'
					}
				: {
						darkMode: true,
						background: '#050508',
						mainBkg: '#0b0b10',
						primaryColor: '#111118',
						primaryTextColor: '#f7f5ee',
						primaryBorderColor: '#ff3b30',
						lineColor: '#f7f5ee',
						secondaryColor: '#111118',
						tertiaryColor: '#050508',
						textColor: '#f7f5ee',
						edgeLabelBackground: '#050508',
						clusterBkg: '#08080c',
						clusterBorder: '#ff3b30',
						actorBkg: '#111118',
						actorBorder: '#ff3b30',
						actorTextColor: '#f7f5ee',
						noteBkgColor: '#111118',
						noteTextColor: '#f7f5ee',
						noteBorderColor: '#ff3b30',
						fontFamily: "'JetBrains Mono', ui-monospace, monospace",
						fontSize: '12px'
					}
		});
		initializedTheme = theme;
	}
	return mermaid;
}

export async function renderMermaid(
	source: string
): Promise<{ svg: string; bindFunctions?: (element: Element) => void }> {
	const run = async () => {
		const mermaid = await getMermaid(isLightTheme() ? 'light' : 'dark');
		const id = `field-mermaid-${++renderSequence}`;
		const result = await mermaid.render(id, source.trim());
		return { svg: result.svg, bindFunctions: result.bindFunctions };
	};
	const next = queue.then(run, run);
	queue = next.then(
		() => undefined,
		() => undefined
	);
	return next;
}

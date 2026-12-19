<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { mount, unmount } from 'svelte';
	import Mermaid from '$lib/pages/blog/Mermaid.svelte';

	let { children }: { children?: Snippet } = $props();
	let rootEl: HTMLDivElement | undefined = $state();

	onMount(() => {
		if (!rootEl) return;
		const mounted = new Map<HTMLElement, Record<string, unknown>>();
		const scan = () => {
			if (!rootEl) return;
			rootEl
				.querySelectorAll('pre > code.language-mermaid, pre.language-mermaid > code')
				.forEach((code) => {
					const pre = code.closest('pre');
					if (!pre) return;
					const source = code.textContent ?? '';
					const holder = document.createElement('div');
					pre.replaceWith(holder);
					mounted.set(holder, mount(Mermaid, { target: holder, props: { chart: source } }));
				});
		};
		scan();
		const observer = new MutationObserver(() => scan());
		observer.observe(rootEl, { childList: true, subtree: true });
		return () => {
			observer.disconnect();
			for (const instance of mounted.values()) void unmount(instance);
		};
	});
</script>

<div class="ui-prose" bind:this={rootEl}>
	{@render children?.()}
</div>

<style>
	.ui-prose {
		color: color-mix(in srgb, var(--field-text, #f7f5ee) 93%, transparent);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 12px;
		line-height: var(--grid, 24px);
	}

	.ui-prose :global(h2),
	.ui-prose :global(h3) {
		color: var(--field-text, #f7f5ee);
		font-family: 'Cabinet Grotesk', 'Helvetica Neue', sans-serif;
		font-weight: 900;
		letter-spacing: -0.03em;
	}

	.ui-prose :global(h2) {
		margin: calc(var(--grid, 24px) * 2) 0 var(--grid, 24px);
		font-size: 36px;
		line-height: calc(var(--grid, 24px) * 2);
	}

	.ui-prose :global(h3) {
		margin: var(--grid, 24px) 0;
		font-size: 14px;
		line-height: var(--grid, 24px);
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.ui-prose :global(p) {
		margin: 0 0 var(--grid, 24px);
	}

	.ui-prose :global(a) {
		color: var(--field-live, #ff3b30);
		text-underline-offset: 3px;
	}

	.ui-prose :global(ul),
	.ui-prose :global(ol) {
		margin: 0 0 var(--grid, 24px);
		padding-left: var(--grid, 24px);
	}

	.ui-prose :global(li) {
		margin: 0;
	}

	.ui-prose :global(code) {
		padding: 0 4px;
		background: var(--field-surface, #08080c);
		color: var(--field-live, #ff3b30);
		font-size: 12px;
	}

	.ui-prose :global(pre) {
		position: relative;
		margin: 0 0 var(--grid, 24px);
		padding: calc(var(--grid, 24px) * 2);
		box-sizing: border-box;
		overflow-x: auto;
		background-color: #050508;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect width='24' height='24' fill='%23ff3b30'/%3E%3Crect x='11' y='7' width='2' height='10' fill='%23050508'/%3E%3Crect x='7' y='11' width='10' height='2' fill='%23050508'/%3E%3C/svg%3E"), url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect width='24' height='24' fill='%23ff3b30'/%3E%3Crect x='11' y='7' width='2' height='10' fill='%23050508'/%3E%3Crect x='7' y='11' width='10' height='2' fill='%23050508'/%3E%3C/svg%3E"), url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect width='24' height='24' fill='%23ff3b30'/%3E%3Crect x='11' y='7' width='2' height='10' fill='%23050508'/%3E%3Crect x='7' y='11' width='10' height='2' fill='%23050508'/%3E%3C/svg%3E"), url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect width='24' height='24' fill='%23ff3b30'/%3E%3Crect x='11' y='7' width='2' height='10' fill='%23050508'/%3E%3Crect x='7' y='11' width='10' height='2' fill='%23050508'/%3E%3C/svg%3E"), url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect width='24' height='24' fill='%23050508'/%3E%3Crect x='8' y='11' width='8' height='2' fill='%23ff3b30' fill-opacity='.55'/%3E%3C/svg%3E"), url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect width='24' height='24' fill='%23050508'/%3E%3Crect x='8' y='11' width='8' height='2' fill='%23ff3b30' fill-opacity='.55'/%3E%3C/svg%3E"), url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect width='24' height='24' fill='%23050508'/%3E%3Crect x='11' y='8' width='2' height='8' fill='%23ff3b30' fill-opacity='.55'/%3E%3C/svg%3E"), url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect width='24' height='24' fill='%23050508'/%3E%3Crect x='11' y='8' width='2' height='8' fill='%23ff3b30' fill-opacity='.55'/%3E%3C/svg%3E");
		background-repeat: no-repeat, no-repeat, no-repeat, no-repeat, repeat-x, repeat-x, repeat-y, repeat-y;
		background-size: 24px 24px;
		background-position:
			0 0,
			100% 0,
			0 100%,
			100% 100%,
			0 0,
			0 100%,
			0 0,
			100% 0;
		color: #f7f5ee;
		font-size: 12px;
		line-height: var(--grid, 24px);
	}

	.ui-prose :global(pre code) {
		display: block;
		min-width: max-content;
		white-space: pre;
	}

	.ui-prose :global(pre code) {
		padding: 0;
		background: transparent;
		color: inherit;
	}

	.ui-prose :global(blockquote) {
		display: grid;
		grid-template-columns: var(--grid, 24px) minmax(0, 1fr);
		gap: var(--grid, 24px);
		align-items: start;
		margin: 0 0 var(--grid, 24px);
		padding: var(--grid, 24px);
		box-sizing: border-box;
		background: var(--field-ink, #050508);
		color: var(--field-text, #f7f5ee);
	}

	.ui-prose :global(blockquote::before) {
		content: '+';
		display: flex;
		align-items: center;
		justify-content: center;
		width: var(--grid, 24px);
		height: var(--grid, 24px);
		background: var(--field-live, #ff3b30);
		color: var(--field-ink, #050508);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 18px;
		font-weight: 700;
		line-height: 1;
	}

	.ui-prose :global(img) {
		display: block;
		max-width: 100%;
		height: auto;
	}
</style>

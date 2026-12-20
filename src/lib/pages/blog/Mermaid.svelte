<script lang="ts">
	import { onMount } from 'svelte';
	import { GRID_SIZE } from '$lib/design/grid';
	import { renderMermaid } from '$lib/pages/blog/mermaid';
	import FieldFrame from '$lib/components/FieldFrame.svelte';
	import Text from '$lib/components/Text.svelte';

	let {
		chart,
		label = 'Mermaid diagram',
		caption = ''
	}: {
		chart: string;
		label?: string;
		caption?: string;
	} = $props();

	let containerEl = $state<HTMLDivElement>();
	let mounted = $state(false);
	let loading = $state(true);
	let error = $state('');
	let themeTick = $state(0);

	onMount(() => {
		mounted = true;
		const query = window.matchMedia('(prefers-color-scheme: light)');
		const onTheme = () => {
			themeTick += 1;
		};
		query.addEventListener('change', onTheme);
		return () => query.removeEventListener('change', onTheme);
	});

	$effect(() => {
		if (!mounted || !containerEl) return;
		const source = chart;
		void themeTick;
		let cancelled = false;
		loading = true;
		error = '';
		containerEl.innerHTML = '';
		renderMermaid(source)
			.then(({ svg, bindFunctions }) => {
				if (cancelled || !containerEl) return;
				containerEl.innerHTML = svg;
				bindFunctions?.(containerEl);
				loading = false;
			})
			.catch((err: unknown) => {
				if (cancelled) return;
				loading = false;
				error = err instanceof Error ? err.message : 'Could not render diagram.';
			});
		return () => {
			cancelled = true;
		};
	});
</script>

<div class="ui-mermaid-frame" style={`--grid:${GRID_SIZE}px`}>
	<FieldFrame>
		<figure class="ui-mermaid">
			<figcaption class="ui-mermaid__head">
				<Text variant="meta" tone="red">Diagram</Text>
				<Text variant="meta" tone="muted">{label}</Text>
			</figcaption>
			{#if loading}
				<Text variant="caption" tone="muted">Rendering diagram…</Text>
			{/if}
			{#if error}
				<Text variant="caption" tone="error">{error}</Text>
				<pre class="ui-mermaid__fallback"><code>{chart}</code></pre>
			{/if}
			<div
				class="ui-mermaid__canvas"
				class:is-loading={loading}
				bind:this={containerEl}
				role="img"
				aria-label={label}
			></div>
			{#if caption}
				<Text variant="caption" tone="muted">{caption}</Text>
			{/if}
		</figure>
	</FieldFrame>
</div>

<style>
	.ui-mermaid-frame {
		width: 100%;
		margin: calc(var(--grid) * 2) 0;
	}

	.ui-mermaid {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		width: 100%;
		margin: 0;
		padding: var(--grid);
		box-sizing: border-box;
		background: var(--site-surface, #08080c);
	}

	.ui-mermaid__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0 18px;
		min-height: var(--grid);
	}

	.ui-mermaid__canvas {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		min-height: calc(var(--grid) * 6);
		overflow-x: auto;
	}

	.ui-mermaid__canvas.is-loading {
		display: none;
	}

	.ui-mermaid__canvas :global(svg) {
		display: block;
		max-width: 100%;
		height: auto;
		margin: 0 auto;
		font-family: 'JetBrains Mono', ui-monospace, monospace !important;
	}

	.ui-mermaid__fallback {
		margin: 0;
		padding: var(--grid);
		box-sizing: border-box;
		overflow-x: auto;
		background: var(--site-bg, #050508);
		color: var(--site-text, #f7f5ee);
		font-size: 12px;
		line-height: var(--grid);
	}
</style>

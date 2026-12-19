<script lang="ts">
	import type { Snippet } from 'svelte';
	import GridBackdrop from '$lib/components/GridBackdrop.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="bg-shell">
	<GridBackdrop anchorSelector=".grid-page" />
	<div class="bg-shell__content">
		{@render children()}
	</div>
</div>

<style>
	:global(html),
	:global(body) {
		margin: 0;
	}

	.bg-shell {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		--grid: 24px;
		position: relative;
		min-height: 100svh;
		background: var(--site-bg, #050508);
		color: var(--site-text, #f7f5ee);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		-webkit-font-smoothing: antialiased;
	}

	.bg-shell__content {
		position: relative;
		z-index: 2;
		min-height: 100svh;
	}
</style>

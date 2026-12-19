<script lang="ts">
	import type { Snippet } from 'svelte';
	import { GRID_SIZE } from '$lib/design/grid';
	import Corners from './Corners.svelte';

	let {
		tag = 'header',
		class: className = '',
		children
	}: {
		tag?: 'header' | 'footer';
		class?: string;
		children?: Snippet;
	} = $props();
</script>

<svelte:element this={tag} class={`page-bar ${tag === 'footer' ? 'is-footer' : ''} ${className}`} style={`--grid:${GRID_SIZE}px`}>
	<Corners size={GRID_SIZE} />
	{@render children?.()}
</svelte:element>

<style>
	.page-bar {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		position: relative;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0 22px;
		box-sizing: border-box;
		min-height: calc(var(--grid) * 3);
		padding: var(--grid);
		background: var(--site-bg, #050508);
	}

	.page-bar.is-footer {
		margin-top: calc(var(--grid) * 2);
	}
</style>

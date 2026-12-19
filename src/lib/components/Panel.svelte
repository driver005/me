<script lang="ts">
	import type { Snippet } from 'svelte';
	import { GRID_SIZE } from '$lib/design/grid';
	import Corners from './Corners.svelte';

	let {
		labelledby,
		corners = GRID_SIZE,
		children
	}: {
		labelledby?: string;
		corners?: number;
		children?: Snippet;
	} = $props();
</script>

<section class="field-panel field-field-bg" aria-labelledby={labelledby} style={`--grid:${GRID_SIZE}px`}>
	<Corners size={corners} />
	{@render children?.()}
</section>

<style>
	.field-panel {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		position: relative;
		width: 100%;
		box-sizing: border-box;
		background-color: color-mix(in srgb, var(--site-bg, #050508) 86%, transparent);
		padding: var(--grid);
	}
</style>

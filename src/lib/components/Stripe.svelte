<script lang="ts">
	import { GRID_SIZE } from '$lib/design/grid';
	import Cell from './Cell.svelte';

	let {
		count = 12,
		size = GRID_SIZE,
		label
	}: { count?: number; seed?: number; size?: number; label?: string } = $props();
	let width = $state(0);
	const total = $derived(width > 0 ? Math.max(2, Math.round(width / size)) : Math.max(2, count));
	const cells = $derived(Array.from({ length: total }, (_, index) => index));
</script>

<div class="field-stripe" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'} bind:clientWidth={width}>
	{#each cells as index (index)}
		<Cell
			plus={index === 0 || index === cells.length - 1}
			stretch={index > 0 && index < cells.length - 1}
			{size}
		/>
	{/each}
</div>

<style>
	.field-stripe {
		display: flex;
		width: 100%;
	}

	.field-stripe :global(.field-cell:first-child),
	.field-stripe :global(.field-cell:last-child) {
		flex: 0 0 auto;
	}
</style>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { GRID_SIZE } from '$lib/design/grid';
	import Cell from './Cell.svelte';

	let {
		children,
		size = GRID_SIZE,
		fit = false
	}: {
		children?: Snippet;
		size?: number;
		fit?: boolean;
	} = $props();

	let frameWidth = $state(0);
	let frameHeight = $state(0);
	const colCount = $derived(Math.max(2, Math.floor((frameWidth - size * 2) / size)));
	const rowCount = $derived(Math.max(2, Math.floor((frameHeight - size * 2) / size)));
	const colCells = $derived(Array.from({ length: colCount }, (_, index) => index));
	const rowCells = $derived(Array.from({ length: rowCount }, (_, index) => index));
</script>

<div
	class="field-frame"
	class:is-fit={fit}
	style={`--grid:${size}px`}
	bind:clientWidth={frameWidth}
	bind:clientHeight={frameHeight}
>
	<span class="field-frame__row" aria-hidden="true">
		<Cell plus {size} />
		{#each colCells as index (index)}<Cell plus={false} stretch {size} />{/each}
		<Cell plus {size} />
	</span>
	<div class="field-frame__mid">
		<span class="field-frame__col" aria-hidden="true">
			{#each rowCells as index (index)}<Cell plus={false} vertical {size} />{/each}
		</span>
		<div class="field-frame__body">
			{@render children?.()}
		</div>
		<span class="field-frame__col" aria-hidden="true">
			{#each rowCells as index (index)}<Cell plus={false} vertical {size} />{/each}
		</span>
	</div>
	<span class="field-frame__row" aria-hidden="true">
		<Cell plus {size} />
		{#each colCells as index (index)}<Cell plus={false} stretch {size} />{/each}
		<Cell plus {size} />
	</span>
</div>

<style>
	.field-frame {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: 100%;
		box-sizing: border-box;
	}

	.field-frame.is-fit {
		width: fit-content;
	}

	.field-frame__row {
		display: flex;
		width: 100%;
		height: var(--grid);
	}

	.field-frame__mid {
		display: flex;
		align-items: stretch;
		width: 100%;
	}

	.field-frame__col {
		display: flex;
		flex: 0 0 auto;
		flex-direction: column;
		width: var(--grid);
	}

	.field-frame__col :global(.field-cell) {
		flex: 1 1 0;
		width: var(--grid);
		height: auto;
		min-height: 0;
	}

	.field-frame__body {
		flex: 1 1 0;
		min-width: 0;
	}
</style>

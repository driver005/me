<script lang="ts">
	import Cell from './Cell.svelte';
	import { GRID_SIZE } from '$lib/design/grid';

	let {
		src,
		alt = '',
		ratio = '16 / 9',
		mobileRatio = ratio,
		corners = true
	}: {
		src: string;
		alt?: string;
		ratio?: string;
		mobileRatio?: string;
		corners?: boolean;
	} = $props();

	let frameWidth = $state(0);
	let frameHeight = $state(0);
	const colCount = $derived(Math.max(2, Math.floor((frameWidth - GRID_SIZE * 2) / GRID_SIZE)));
	const rowCount = $derived(Math.max(2, Math.floor((frameHeight - GRID_SIZE * 2) / GRID_SIZE)));
	const colCells = $derived(Array.from({ length: colCount }, (_, index) => index));
	const rowCells = $derived(Array.from({ length: rowCount }, (_, index) => index));
</script>

<figure class="ui-cover" style={`--grid:${GRID_SIZE}px;--ratio:${ratio};--ratio-mobile:${mobileRatio};`}>
	{#if corners}
		<span class="ui-cover__frame" aria-hidden="true" bind:clientWidth={frameWidth} bind:clientHeight={frameHeight}>
			<span class="ui-cover__row">
				<Cell plus size={GRID_SIZE} />
				{#each colCells as index (index)}<Cell plus={false} stretch size={GRID_SIZE} />{/each}
				<Cell plus size={GRID_SIZE} />
			</span>
			<span class="ui-cover__mid">
				<span class="ui-cover__col">
					{#each rowCells as index (index)}<Cell plus={false} vertical size={GRID_SIZE} />{/each}
				</span>
				<img {src} {alt} style="aspect-ratio:var(--ratio);" loading="lazy" draggable="false" />
				<span class="ui-cover__col">
					{#each rowCells as index (index)}<Cell plus={false} vertical size={GRID_SIZE} />{/each}
				</span>
			</span>
			<span class="ui-cover__row">
				<Cell plus size={GRID_SIZE} />
				{#each colCells as index (index)}<Cell plus={false} stretch size={GRID_SIZE} />{/each}
				<Cell plus size={GRID_SIZE} />
			</span>
		</span>
	{:else}
		<img {src} {alt} style="aspect-ratio:var(--ratio);" loading="lazy" draggable="false" />
	{/if}
</figure>

<style>
	.ui-cover {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		display: block;
		width: 100%;
		margin: 0;
		padding: 0;
		background: transparent;
	}

	.ui-cover__frame {
		display: flex;
		flex-direction: column;
		width: 100%;
		box-sizing: border-box;
	}

	.ui-cover__row {
		display: flex;
		width: 100%;
		height: var(--grid);
	}

	.ui-cover__mid {
		display: flex;
		align-items: stretch;
		width: 100%;
	}

	.ui-cover__col {
		display: flex;
		flex: 0 0 auto;
		flex-direction: column;
		width: var(--grid);
	}

	.ui-cover__col :global(.field-cell) {
		flex: 1 1 0;
		width: var(--grid);
		height: auto;
		min-height: 0;
	}

	@media (max-width: 760px) {
		.ui-cover__mid img,
		.ui-cover > img {
			aspect-ratio: var(--ratio-mobile) !important;
		}
	}

	.ui-cover__mid img,
	.ui-cover > img {
		display: block;
		flex: 1 1 0;
		min-width: 0;
		width: 0;
		height: 100%;
		object-fit: cover;
		background: var(--site-bg, #050508);
	}
</style>

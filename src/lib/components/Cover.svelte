<script lang="ts">
	import Cell from './Cell.svelte';
	import { GRID_SIZE } from '$lib/design/grid';

	let {
		src,
		alt = '',
		ratio = '16 / 9',
		mobileRatio = ratio,
		corners = true,
		bleed = false
	}: {
		src: string;
		alt?: string;
		ratio?: string;
		mobileRatio?: string;
		corners?: boolean;
		bleed?: boolean;
	} = $props();

	let frameWidth = $state(0);
	let frameHeight = $state(0);
	const colInset = $derived(bleed ? 0 : GRID_SIZE * 2);
	const rowInset = $derived(bleed ? 0 : GRID_SIZE * 2);
	const colCount = $derived(Math.max(2, Math.floor((frameWidth - colInset) / GRID_SIZE)));
	const rowCount = $derived(Math.max(2, Math.floor((frameHeight - rowInset) / GRID_SIZE)));
	const colCells = $derived(Array.from({ length: colCount }, (_, index) => index));
	const rowCells = $derived(Array.from({ length: rowCount }, (_, index) => index));
</script>

<figure class="ui-cover" class:is-bleed={bleed} style={`--grid:${GRID_SIZE}px;--ratio:${ratio};--ratio-mobile:${mobileRatio};`}>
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


	.ui-cover.is-bleed {
		position: relative;
	}

	.ui-cover.is-bleed .ui-cover__frame {
		position: relative;
		display: block;
		width: 100%;
		height: 100%;
	}

	.ui-cover.is-bleed .ui-cover__row {
		position: absolute;
		left: calc(var(--grid) * -1);
		z-index: 2;
		width: calc(100% + var(--grid) * 2);
		height: var(--grid);
	}

	.ui-cover.is-bleed .ui-cover__row:first-child {
		top: calc(var(--grid) * -1);
	}

	.ui-cover.is-bleed .ui-cover__row:last-child {
		bottom: calc(var(--grid) * -1);
	}

	.ui-cover.is-bleed .ui-cover__mid {
		position: relative;
		display: block;
		width: 100%;
		height: 100%;
	}

	.ui-cover.is-bleed .ui-cover__col {
		position: absolute;
		top: 0;
		bottom: 0;
		z-index: 2;
		width: var(--grid);
		height: auto;
	}

	.ui-cover.is-bleed .ui-cover__col:first-child {
		left: calc(var(--grid) * -1);
	}

	.ui-cover.is-bleed .ui-cover__col:last-child {
		right: calc(var(--grid) * -1);
	}

	.ui-cover.is-bleed .ui-cover__mid img {
		position: relative;
		z-index: 1;
		width: 100%;
		height: auto;
		flex: none;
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

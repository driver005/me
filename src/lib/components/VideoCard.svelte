<script lang="ts">
	import { GRID_SIZE } from '$lib/design/grid';
	import Cell from './Cell.svelte';
	import Text from './Text.svelte';

	let {
		id,
		title,
		href
	}: {
		id?: string;
		title: string;
		href: string;
	} = $props();

	let width = $state(0);
	const total = $derived(Math.max(2, Math.round(width / GRID_SIZE)));
	const inner = $derived(Array.from({ length: Math.max(1, total - 2) }, (_, index) => index));
	const side = Array.from({ length: 4 }, (_, index) => index);
</script>

<a
	class="field-video"
	href={href}
	target="_blank"
	rel="noopener noreferrer"
	aria-label={title}
	data-video-id={id}
	style={`--grid:${GRID_SIZE}px`}
>
	<span class="field-video__frame" aria-hidden="true" bind:clientWidth={width}>
		<span class="field-video__row">
			<Cell plus size={GRID_SIZE} />
			{#each inner as index (index)}<Cell plus={false} stretch size={GRID_SIZE} />{/each}
			<Cell plus size={GRID_SIZE} />
		</span>
		<span class="field-video__mid">
			<span class="field-video__col">
				{#each side as index (index)}<Cell plus={false} vertical size={GRID_SIZE} />{/each}
			</span>
			<span class="field-video__stage">
				<span class="field-video__play"><span class="field-video__triangle"></span></span>
			</span>
			<span class="field-video__col">
				{#each side as index (index)}<Cell plus={false} vertical size={GRID_SIZE} />{/each}
			</span>
		</span>
		<span class="field-video__row">
			<Cell plus size={GRID_SIZE} />
			{#each inner as index (index)}<Cell plus={false} stretch size={GRID_SIZE} />{/each}
			<Cell plus size={GRID_SIZE} />
		</span>
	</span>
	<span class="field-video__title"><Text variant="caption">{title}</Text></span>
</a>

<style>
	.field-video {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		width: 100%;
		min-width: 0;
		color: var(--site-text, #f7f5ee);
		text-decoration: none;
		outline: none;
	}

	.field-video__frame {
		display: flex;
		flex-direction: column;
		width: 100%;
	}

	.field-video__row {
		display: flex;
		width: 100%;
		height: var(--grid);
	}

	.field-video__mid {
		display: flex;
		align-items: stretch;
		width: 100%;
	}

	.field-video__col {
		display: flex;
		flex: 0 0 auto;
		flex-direction: column;
		width: var(--grid);
	}

	.field-video__stage {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		height: calc(var(--grid) * 4);
		min-width: 0;
		background: var(--site-ink, #050508);
	}

	.field-video__play {
		display: flex;
		align-items: center;
		justify-content: center;
		width: var(--grid);
		height: var(--grid);
		background: var(--site-live, #ff3b30);
		transition: background-color 100ms linear;
	}

	.field-video__triangle {
		display: block;
		width: 0;
		height: 0;
		margin-left: 2px;
		border-top: 5px solid transparent;
		border-bottom: 5px solid transparent;
		border-left: 8px solid var(--site-ink, #050508);
		transition: border-left-color 100ms linear;
	}

	.field-video:hover .field-video__play,
	.field-video:focus-visible .field-video__play {
		background: var(--site-ink, #050508);
	}

	.field-video:hover .field-video__triangle,
	.field-video:focus-visible .field-video__triangle {
		border-left-color: var(--site-live, #ff3b30);
	}

	.field-video__title {
		display: block;
		--field-text-color: var(--site-text, #f7f5ee);
		transition: --field-text-color 100ms linear;
	}

	.field-video:hover .field-video__title,
	.field-video:focus-visible .field-video__title {
		--field-text-color: var(--site-live, #ff3b30);
	}

	.field-video:focus-visible .field-video__play {
		outline: 1px dotted var(--site-live, #ff3b30);
		outline-offset: 2px;
	}
</style>

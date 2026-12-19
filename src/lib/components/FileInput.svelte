<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Cell from './Cell.svelte';
	import Text from './Text.svelte';
	import { GRID_SIZE } from '$lib/design/grid';

	type Props = Omit<HTMLInputAttributes, 'type' | 'value'> & {
		label: string;
		value?: string;
	};

	let { label, value = '', id, ...rest }: Props = $props();
	const uid = $props.id();
	const resolvedId = $derived(id ?? uid);
</script>

<label class="ui-file" for={resolvedId} style={`--grid:${GRID_SIZE}px`}>
	<Text variant="meta" tone="muted">{label}</Text>
	<span class="ui-file__row">
		<Cell plus size={GRID_SIZE} />
		<span class="ui-file__body">
			<input id={resolvedId} class="ui-file__control" type="file" {...rest} />
			<Text variant="caption" tone="muted">{value || 'Choose file…'}</Text>
		</span>
		<Cell plus size={GRID_SIZE} />
	</span>
</label>

<style>
	.ui-file {
		display: flex;
		flex-direction: column;
		gap: calc(var(--grid) / 2);
		min-width: 0;
	}

	.ui-file__row {
		display: flex;
		align-items: center;
		height: var(--grid);
	}

	.ui-file__body {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 8px;
		min-width: 0;
		height: var(--grid);
		padding: 0 calc(var(--grid) / 2);
		box-sizing: border-box;
		background: var(--field-ink, #050508);
	}

	.ui-file__control {
		max-width: 100%;
		border: 0;
		background: transparent;
		color: var(--field-text, #f7f5ee);
		font: inherit;
		font-size: 11px;
		line-height: var(--grid);
	}

	.ui-file__control::file-selector-button {
		height: var(--grid);
		margin-right: 8px;
		border: 0;
		border-radius: 0;
		background: var(--field-live, #ff3b30);
		color: var(--field-ink, #050508);
		font: inherit;
		font-size: 10px;
		cursor: pointer;
	}
</style>

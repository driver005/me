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
			<Text variant="caption" tone="muted">{value || 'Choose file…'}</Text>
			<input id={resolvedId} class="ui-file__control" type="file" {...rest} />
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
		position: relative;
		display: flex;
		flex: 1 1 0;
		align-items: center;
		min-width: 0;
		height: var(--grid);
		padding: 0 calc(var(--grid) / 2);
		box-sizing: border-box;
		overflow: hidden;
		background: var(--field-ink, #050508);
	}

	.ui-file__body :global(.field-text) {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.ui-file__control {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		opacity: 0;
		cursor: pointer;
	}

	.ui-file:has(.ui-file__control:focus-visible) .ui-file__row {
		outline: 1px dotted var(--field-live, #ff3b30);
		outline-offset: 4px;
	}

	.ui-file:has(.ui-file__control:disabled) {
		opacity: 0.52;
		cursor: not-allowed;
	}
</style>

<script lang="ts">
	import type { HTMLTextareaAttributes } from 'svelte/elements';
	import Cell from './Cell.svelte';
	import Text from './Text.svelte';
	import { GRID_SIZE } from '$lib/design/grid';

	type Props = Omit<HTMLTextareaAttributes, 'value'> & {
		label: string;
		value?: string;
		error?: string;
	};

	let { label, value = $bindable(''), error = '', id, ...rest }: Props = $props();
	const uid = $props.id();
	const resolvedId = $derived(id ?? uid);
	let width = $state(0);
	const count = $derived(Math.max(4, Math.floor((width - GRID_SIZE * 2) / GRID_SIZE)));
	const cells = $derived(Array.from({ length: count }, (_, index) => index));
</script>

<label class="ui-textarea" for={resolvedId} style={`--grid:${GRID_SIZE}px`}>
	<Text variant="meta" tone="muted">{label}</Text>
	<span class="ui-textarea__ring" bind:clientWidth={width}>
		<span class="ui-textarea__row" aria-hidden="true">
			<Cell plus size={GRID_SIZE} />
			{#each cells as index (index)}<Cell plus={false} size={GRID_SIZE} stretch />{/each}
			<Cell plus size={GRID_SIZE} />
		</span>
		<span class="ui-textarea__mid">
			<Cell plus size={GRID_SIZE} />
			<textarea id={resolvedId} class="ui-textarea__control" bind:value {...rest}></textarea>
			<Cell plus size={GRID_SIZE} />
		</span>
		<span class="ui-textarea__row" aria-hidden="true">
			<Cell plus size={GRID_SIZE} />
			{#each cells as index (index)}<Cell plus={false} size={GRID_SIZE} stretch />{/each}
			<Cell plus size={GRID_SIZE} />
		</span>
	</span>
	{#if error}<Text variant="body" tone="error">{error}</Text>{/if}
</label>

<style>
	.ui-textarea {
		display: flex;
		flex-direction: column;
		gap: calc(var(--grid) / 2);
		width: 100%;
		min-width: 0;
	}

	.ui-textarea__ring {
		display: flex;
		flex-direction: column;
		width: 100%;
	}

	.ui-textarea__row {
		display: flex;
		height: var(--grid);
	}

	.ui-textarea__mid {
		display: flex;
		align-items: stretch;
		min-height: var(--grid);
	}

	.ui-textarea__control {
		flex: 1;
		min-width: 0;
		min-height: calc(var(--grid) * 2);
		box-sizing: border-box;
		border: 0;
		border-radius: 0;
		background: var(--field-ink, #050508);
		color: var(--field-text, #f7f5ee);
		caret-color: var(--field-live, #ff3b30);
		font: inherit;
		font-size: 12px;
		line-height: var(--grid);
		padding: calc(var(--grid) / 4) calc(var(--grid) / 2);
		resize: vertical;
	}

	.ui-textarea__control:focus {
		outline: none;
		background: #0c0c12;
	}

	.ui-textarea__control::placeholder {
		color: color-mix(in srgb, var(--field-text, #f7f5ee) 35%, transparent);
	}
</style>

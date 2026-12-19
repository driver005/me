<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { GRID_SIZE } from '$lib/design/grid';
	import Cell from './Cell.svelte';
	import Text from './Text.svelte';

	type Props = Omit<HTMLInputAttributes, 'type' | 'checked'> & {
		label: string;
		checked?: boolean;
	};

	let { label, checked = $bindable(false), id, ...rest }: Props = $props();
	const inputId = $props.id();
	const resolvedId = $derived(id ?? inputId);
</script>

<label class="field-checkbox" for={resolvedId} style={`--grid:${GRID_SIZE}px`}>
	<input id={resolvedId} class="field-checkbox__input" type="checkbox" bind:checked {...rest} />
	<Cell plus={checked} size={GRID_SIZE} pulse={checked} />
	<span class="field-checkbox__label"><Text>{label}</Text></span>
</label>

<style>
	.field-checkbox {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 12px;
		height: var(--grid);
		max-width: 100%;
		cursor: pointer;
		user-select: none;
	}

	.field-checkbox__input {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.field-checkbox__label {
		display: block;
		--field-text-color: var(--site-text, #f7f5ee);
	}

	.field-checkbox:hover .field-checkbox__label {
		--field-text-color: var(--site-live, #ff3b30);
	}

	.field-checkbox__input:focus-visible + :global(.field-cell) {
		outline: 1px dotted var(--site-text, #f7f5ee);
		outline-offset: 4px;
	}

	.field-checkbox:has(.field-checkbox__input:disabled) {
		opacity: 0.52;
		cursor: not-allowed;
	}
</style>

<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { GRID_SIZE } from '$lib/design/grid';
	import Cell from './Cell.svelte';
	import Text from './Text.svelte';

	type Props = Omit<HTMLInputAttributes, 'value' | 'size'> & {
		label: string;
		value?: string;
		size?: 'md' | 'lg';
		error?: string;
		hint?: string;
	};

	let { label, value = $bindable(''), size = 'md', id, error = '', hint = '', onfocus, onblur, ...rest }: Props = $props();
	const inputId = $props.id();
	const resolvedId = $derived(id ?? inputId);
	let focused = $state(false);
	let ringWidth = $state(0);
	const leadPlus = $derived(focused || value.length > 0);
	const ringCount = $derived(Math.max(4, Math.floor((ringWidth - GRID_SIZE * 2) / GRID_SIZE)));
	const ringCells = $derived(Array.from({ length: ringCount }, (_, index) => index));

	function handleFocus(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }): void {
		focused = true;
		onfocus?.(event);
	}

	function handleBlur(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }): void {
		focused = false;
		onblur?.(event);
	}
</script>

<label class="field-input field-input--{size}" for={resolvedId} style={`--grid:${GRID_SIZE}px`}>
	<span class="field-input__label"><Text>{label}</Text></span>
	<span class="field-input__ring" bind:clientWidth={ringWidth}>
		<span class="field-input__ring-row" aria-hidden="true">
			<Cell plus size={GRID_SIZE} />
			{#each ringCells as index (index)}
				<Cell plus={false} size={GRID_SIZE} stretch />
			{/each}
			<Cell plus size={GRID_SIZE} />
		</span>
		<span class="field-input__ring-mid">
			<Cell plus={leadPlus} size={GRID_SIZE} />
			<input
				id={resolvedId}
				class="field-input__control"
				bind:value
				onfocus={handleFocus}
				onblur={handleBlur}
				{...rest}
			/>
			<Cell plus={leadPlus} size={GRID_SIZE} />
		</span>
		<span class="field-input__ring-row" aria-hidden="true">
			<Cell plus size={GRID_SIZE} />
			{#each ringCells as index (index)}
				<Cell plus={false} size={GRID_SIZE} stretch />
			{/each}
			<Cell plus size={GRID_SIZE} />
		</span>
	</span>
	{#if hint}<Text variant="meta" tone="muted">{hint}</Text>{/if}
	{#if error}<Text variant="body" tone="error">{error}</Text>{/if}
</label>

<style>
	.field-input {
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		width: 100%;
		min-width: 0;
	}

	.field-input__label {
		display: block;
		line-height: var(--grid);
	}

	.field-input__ring {
		display: flex;
		flex-direction: column;
		width: 100%;
		min-width: 0;
	}

	.field-input__ring-row {
		display: flex;
		width: 100%;
		height: var(--grid);
	}

	.field-input__ring-mid {
		display: flex;
		align-items: center;
		width: 100%;
		height: var(--grid);
	}

	.field-input__control {
		flex: 1 1 0;
		width: 0;
		height: var(--grid);
		min-width: 0;
		box-sizing: border-box;
		border: 0;
		border-radius: 0;
		background: var(--field-ink, #050508);
		color: var(--field-text, #f7f5ee);
		caret-color: var(--field-live, #ff3b30);
		font: inherit;
		font-size: 12px;
		line-height: var(--grid);
		padding: 0 12px;
	}

	.field-input--lg .field-input__control {
		font-size: 14px;
	}

	.field-input__control::placeholder {
		color: color-mix(in srgb, var(--field-text, #f7f5ee) 35%, transparent);
	}

	.field-input__control:focus {
		outline: none;
	}

	.field-input__control:disabled {
		opacity: 0.52;
		cursor: not-allowed;
	}

	.field-input:has(.field-input__control:disabled) {
		opacity: 0.56;
	}
</style>

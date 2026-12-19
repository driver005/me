<script lang="ts">
	import Text from './Text.svelte';

	let {
		index,
		label,
		current = false,
		disabled = false,
		onclick
	}: {
		index: number;
		label: string;
		current?: boolean;
		disabled?: boolean;
		onclick?: () => void;
	} = $props();
</script>

<button type="button" class="ui-list-row" class:is-current={current} {disabled} {onclick}>
	<Text variant="meta" tone="red">{String(index + 1).padStart(2, '0')}</Text>
	<Text variant="body">{label}</Text>
	<span class="ui-list-row__arrow" aria-hidden="true">↗</span>
</button>

<style>
	.ui-list-row {
		display: grid;
		grid-template-columns: 24px minmax(0, 1fr) 14px;
		align-items: center;
		gap: 8px;
		width: 100%;
		min-height: var(--grid, 24px);
		padding: 4px 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		text-align: left;
		cursor: pointer;
	}

	.ui-list-row :global(.ui-text) {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.ui-list-row__arrow {
		color: var(--field-live, #ff3b30);
		font-size: 10px;
		opacity: 0;
	}

	.ui-list-row:hover,
	.ui-list-row:focus-visible,
	.ui-list-row.is-current {
		background: color-mix(in srgb, var(--field-live, #ff3b30) 12%, transparent);
		outline: none;
	}

	.ui-list-row:hover .ui-list-row__arrow,
	.ui-list-row.is-current .ui-list-row__arrow {
		opacity: 1;
	}

	.ui-list-row:disabled {
		opacity: 0.5;
		cursor: wait;
	}
</style>

<script lang="ts">
	import { GRID_SIZE } from '$lib/design/grid';

	let {
		plus = true,
		size = GRID_SIZE,
		pulse = false,
		stretch = false,
		vertical = false
	}: {
		plus?: boolean;
		size?: number;
		pulse?: boolean;
		stretch?: boolean;
		vertical?: boolean;
	} = $props();
</script>

<span
	class="field-cell"
	class:is-plus={plus}
	class:is-pulse={pulse}
	class:is-stretch={stretch}
	class:is-vertical={vertical}
	style={`--cell-size:${size}px;`}
	aria-hidden="true"
></span>

<style>
	.field-cell {
		position: relative;
		display: block;
		flex: 0 0 auto;
		width: var(--cell-size);
		height: var(--cell-size);
	}

	.field-cell.is-stretch {
		flex: 1 1 0;
		width: auto;
		min-width: 0;
	}

	.field-cell.is-plus {
		background: var(--field-live, #ff3b30);
	}

	.field-cell.is-plus::before,
	.field-cell.is-plus::after {
		content: '';
		position: absolute;
		background: var(--field-ink, #050508);
	}

	.field-cell.is-plus::before {
		left: calc(50% - max(1px, calc(var(--cell-size) * 0.04)));
		top: 22%;
		width: max(2px, calc(var(--cell-size) * 0.08));
		height: 56%;
	}

	.field-cell.is-plus::after {
		top: calc(50% - max(1px, calc(var(--cell-size) * 0.04)));
		left: 22%;
		height: max(2px, calc(var(--cell-size) * 0.08));
		width: 56%;
	}

	.field-cell:not(.is-plus) {
		background: var(--field-ink, #050508);
	}

	.field-cell:not(.is-plus)::before {
		content: '';
		position: absolute;
		left: 50%;
		top: 50%;
		width: max(6px, calc(var(--cell-size) * 0.34));
		height: max(1.8px, calc(var(--cell-size) * 0.075));
		background: var(--field-live, #ff3b30);
		opacity: 0.55;
		transform: translate(-50%, -50%);
	}

	.field-cell.is-vertical:not(.is-plus)::before {
		width: max(1.8px, calc(var(--cell-size) * 0.075));
		height: max(6px, calc(var(--cell-size) * 0.34));
	}

	.field-cell.is-pulse {
		animation: field-cell-pulse 420ms cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	@keyframes field-cell-pulse {
		0% {
			transform: scale(0.55) rotate(-45deg);
		}
		55% {
			transform: scale(1.18) rotate(6deg);
		}
		100% {
			transform: scale(1) rotate(0deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.field-cell.is-pulse {
			animation: none;
		}
	}
</style>

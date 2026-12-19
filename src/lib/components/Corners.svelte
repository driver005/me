<script lang="ts">
	import { GRID_SIZE } from '$lib/design/grid';
	import Cell from './Cell.svelte';

	let {
		size = GRID_SIZE,
		burst = false
	}: {
		size?: number;
		burst?: boolean;
	} = $props();

	const corners = ['tl', 'tr', 'bl', 'br'] as const;
</script>

<span class="field-corners" class:is-burst={burst} style={`--corner-size:${size}px`} aria-hidden="true">
	{#each corners as corner (corner)}
		<span class="field-corner field-corner--{corner}">
			<Cell plus {size} />
		</span>
	{/each}
</span>

<style>
	.field-corners {
		position: absolute;
		inset: 0;
		z-index: 3;
		pointer-events: none;
	}

	.field-corner {
		position: absolute;
		display: block;
		line-height: 0;
	}

	/* Corner cells sit fully outside the box, on the grid background. */
	.field-corner--tl {
		top: calc(var(--corner-size) * -1);
		left: calc(var(--corner-size) * -1);
	}

	.field-corner--tr {
		top: calc(var(--corner-size) * -1);
		left: 100%;
	}

	.field-corner--bl {
		top: 100%;
		left: calc(var(--corner-size) * -1);
	}

	.field-corner--br {
		top: 100%;
		left: 100%;
	}

	.field-corners.is-burst .field-corner {
		animation: field-corner-pop 420ms cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	@keyframes field-corner-pop {
		0% {
			transform: scale(1) rotate(0deg);
		}
		35% {
			transform: scale(1.55) rotate(90deg);
		}
		100% {
			transform: scale(1) rotate(90deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.field-corners.is-burst .field-corner {
			animation: none;
		}
	}
</style>

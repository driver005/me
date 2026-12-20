<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { GRID_SIZE } from '$lib/design/grid';
	import Cell from './Cell.svelte';

	type Props = Omit<HTMLButtonAttributes, 'children'> & {
		label: string;
		lead?: string;
		trail?: string;
		variant?: 'solid' | 'outline' | 'ghost';
		size?: 'sm' | 'md';
	};

	let {
		label,
		lead = '',
		trail = '',
		variant = 'solid',
		size = 'md',
		type = 'button',
		onclick,
		...rest
	}: Props = $props();

	let burstCount = $state(0);
	let clicking = $state(false);
	let burstTimer: ReturnType<typeof setTimeout> | undefined;
	const chars = $derived([...label]);

	function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }): void {
		if (!event.currentTarget.disabled) {
			burstCount += 1;
			clicking = true;
			if (burstTimer) clearTimeout(burstTimer);
			burstTimer = setTimeout(() => {
				clicking = false;
				burstTimer = undefined;
			}, 470);
		}
		onclick?.(event);
	}

	onDestroy(() => {
		if (burstTimer) clearTimeout(burstTimer);
	});
</script>

<button
	{type}
	class="field-button field-button--{variant} field-button--{size}"
	class:is-bursting={clicking}
	style={`--btn-cell:${GRID_SIZE}px`}
	aria-label={lead || trail ? `${lead || trail}: ${label}` : label}
	onclick={handleClick}
	{...rest}
>
	<span class="field-button__edge" aria-hidden="true">
		{#if lead}
			<span class="field-button__mark">{lead}</span>
		{:else}
			<Cell plus size={GRID_SIZE} />
		{/if}
	</span>
	<span class="field-button__chars">
		{#each chars as char, index (index)}
			<span class="field-button__char" style={`--i:${index}`} aria-hidden="true">
				{char === ' ' ? '\u00a0' : char}
			</span>
		{/each}
	</span>
	<span class="field-button__edge" aria-hidden="true">
		{#if trail}
			<span class="field-button__mark">{trail}</span>
		{:else}
			<Cell plus size={GRID_SIZE} />
		{/if}
	</span>
	{#key burstCount}
		{#if clicking}
			<span class="field-button__burst" aria-hidden="true">
				<span class="field-button__pop field-button__pop--center"><Cell plus size={GRID_SIZE} /></span>
				<span class="field-button__pop field-button__pop--tl"><Cell plus size={GRID_SIZE / 2} /></span>
				<span class="field-button__pop field-button__pop--tr"><Cell plus size={GRID_SIZE / 2} /></span>
				<span class="field-button__pop field-button__pop--bl"><Cell plus size={GRID_SIZE / 2} /></span>
				<span class="field-button__pop field-button__pop--br"><Cell plus size={GRID_SIZE / 2} /></span>
			</span>
		{/if}
	{/key}
</button>

<style>
	.field-button {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		position: relative;
		display: inline-grid;
		grid-auto-flow: column;
		grid-auto-columns: var(--btn-cell);
		align-items: stretch;
		width: fit-content;
		max-width: 100%;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
		font: inherit;
		line-height: 1;
		cursor: pointer;
		overflow: visible;
	}

	.field-button__edge {
		display: block;
		width: var(--btn-cell);
		height: var(--btn-cell);
		line-height: 0;
	}

	.field-button__mark {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--btn-cell);
		height: var(--btn-cell);
		background: var(--field-live, #ff3b30);
		color: var(--field-ink, #050508);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 12px;
		font-weight: 700;
		line-height: 1;
	}

	.field-button__chars {
		display: contents;
	}

	.field-button__char {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--btn-cell);
		height: var(--btn-cell);
		box-sizing: border-box;
		padding: 0;
		background: transparent;
		color: var(--field-live, #ff3b30);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0;
		line-height: 1;
		transition:
			background-color 90ms linear,
			color 90ms linear;
	}

	.field-button:hover .field-button__char,
	.field-button:focus-visible .field-button__char,
	.field-button:active .field-button__char {
		background: var(--field-live, #ff3b30);
		color: var(--field-ink, #050508);
	}

	.field-button__edge :global(.field-cell.is-plus) {
		background: var(--field-live, #ff3b30);
	}

	.field-button__edge :global(.field-cell.is-plus)::before,
	.field-button__edge :global(.field-cell.is-plus)::after {
		background: var(--field-ink, #050508);
	}

	.field-button:focus-visible {
		outline: none;
	}

	.field-button:focus-visible .field-button__chars {
		outline: 1px dotted var(--field-live, #ff3b30);
		outline-offset: 5px;
	}

	.field-button:disabled {
		cursor: wait;
	}

	.field-button:disabled .field-button__chars {
		opacity: 0.42;
	}

	.field-button:disabled .field-button__edge {
		opacity: 1;
	}

	.field-button--outline .field-button__char,
	.field-button--ghost .field-button__char {
		color: var(--field-live, #ff3b30);
	}

	.field-button--ghost .field-button__char {
		color: color-mix(in srgb, var(--field-text, #f7f5ee) 70%, transparent);
	}

	.field-button--ghost:hover .field-button__char,
	.field-button--ghost:focus-visible .field-button__char,
	.field-button--ghost:active .field-button__char {
		background: var(--field-live, #ff3b30);
		color: var(--field-ink, #050508);
	}

	.field-button.is-bursting .field-button__char {
		animation: field-button-char-pop 420ms cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--i) * 10ms);
	}

	.field-button__burst {
		position: absolute;
		z-index: 2;
		top: 50%;
		left: 50%;
		display: block;
		width: 0;
		height: 0;
		pointer-events: none;
	}

	.field-button__pop {
		position: absolute;
		top: 0;
		left: 0;
		display: block;
		line-height: 0;
		transform: translate(-50%, -50%);
		animation: field-button-cell-fly 460ms cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	.field-button__pop--center {
		--tx: 0px;
		--ty: 0px;
		animation-name: field-button-cell-center;
	}

	.field-button__pop--tl {
		--tx: -32px;
		--ty: -22px;
	}

	.field-button__pop--tr {
		--tx: 32px;
		--ty: -22px;
	}

	.field-button__pop--bl {
		--tx: -32px;
		--ty: 22px;
	}

	.field-button__pop--br {
		--tx: 32px;
		--ty: 22px;
	}

	@keyframes field-button-char-pop {
		0% {
			transform: scale(1);
		}
		35% {
			transform: scale(0.86);
		}
		100% {
			transform: scale(1);
		}
	}

	@keyframes field-button-cell-center {
		0% {
			opacity: 0;
			transform: translate(-50%, -50%) scale(0.15) rotate(0deg);
		}
		30% {
			opacity: 1;
			transform: translate(-50%, -50%) scale(1.1) rotate(45deg);
		}
		100% {
			opacity: 0;
			transform: translate(-50%, -50%) scale(2.2) rotate(135deg);
		}
	}

	@keyframes field-button-cell-fly {
		0% {
			opacity: 0;
			transform: translate(-50%, -50%) scale(0.3) rotate(0deg);
		}
		30% {
			opacity: 1;
			transform: translate(-50%, -50%) scale(1) rotate(0deg);
		}
		100% {
			opacity: 0;
			transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(1.15) rotate(90deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.field-button.is-bursting .field-button__char,
		.field-button__pop {
			animation: none;
		}

		.field-button__char {
			transition: none;
		}
	}
</style>

<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { GRID_SIZE } from '$lib/design/grid';
	import Button from '$lib/components/Button.svelte';
	import FieldFrame from '$lib/components/FieldFrame.svelte';
	import Text from '$lib/components/Text.svelte';

	type Tile = { id: number; symbol: string };
	const SYMBOLS = ['◆', '▲', '●', '■', '✦', '◇', '△', '○'];

	let { pairs = 8 }: { pairs?: number } = $props();
	const totalPairs = $derived(Math.max(2, Math.min(8, pairs)));
	let tiles = $state<Tile[]>([]);
	let open = $state<number[]>([]);
	let matched = $state<Set<number>>(new Set());
	let moves = $state(0);
	let lock = $state(false);
	let timers: ReturnType<typeof setTimeout>[] = [];

	function shuffle(): void {
		for (const t of timers) clearTimeout(t);
		timers = [];
		const chosen = SYMBOLS.slice(0, totalPairs);
		const next = [...chosen, ...chosen].map((symbol, id) => ({ id, symbol }));
		for (let i = next.length - 1; i > 0; i -= 1) {
			const j = Math.floor(Math.random() * (i + 1));
			[next[i], next[j]] = [next[j]!, next[i]!];
		}
		tiles = next;
		open = [];
		matched = new Set();
		moves = 0;
		lock = false;
	}

	function flip(index: number): void {
		if (lock || matched.has(index) || open.includes(index)) return;
		if (open.length === 0) {
			open = [index];
			return;
		}
		const first = open[0]!;
		open = [first, index];
		moves += 1;
		if (tiles[first]?.symbol === tiles[index]?.symbol) {
			const nextMatched = new Set(matched);
			nextMatched.add(first);
			nextMatched.add(index);
			matched = nextMatched;
			open = [];
			return;
		}
		lock = true;
		timers.push(
			setTimeout(() => {
				open = [];
				lock = false;
			}, 760)
		);
	}

	onMount(shuffle);
	onDestroy(() => timers.forEach(clearTimeout));
</script>

<div class="ui-memory-frame" style={`--grid:${GRID_SIZE}px`}>
	<FieldFrame>
		<section class="ui-memory" aria-label="Memory game">
			<div class="ui-memory__head">
		<Text variant="meta" tone="red">Memory</Text>
		<Text variant="meta" tone="muted">{matched.size / 2} / {totalPairs} pairs · {moves} moves</Text>
	</div>
	<div class="ui-memory__board" role="grid" aria-label="Card grid">
		{#each tiles as tile, index (tile.id)}
			{@const revealed = open.includes(index) || matched.has(index)}
			<button
				type="button"
				class="ui-memory__tile"
				class:is-open={revealed}
				class:is-found={matched.has(index)}
				aria-label={revealed ? `Card ${tile.symbol}` : 'Hidden card'}
				onclick={() => flip(index)}
			>
				{#if revealed}<span aria-hidden="true">{tile.symbol}</span>{/if}
			</button>
		{/each}
	</div>
	<div class="ui-memory__foot">
		<Text variant="caption" tone="muted" role="status" aria-live="polite">
			{matched.size === tiles.length && tiles.length > 0 ? 'Complete.' : 'Match every pair.'}
		</Text>
		<Button label="Reset" size="sm" variant="outline" onclick={shuffle} />
	</div>
		</section>
	</FieldFrame>
</div>

<style>
	.ui-memory-frame {
		width: 100%;
		margin: calc(var(--grid) * 2) 0;
	}

	.ui-memory {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		width: 100%;
		max-width: 100%;
		margin: 0;
		padding: var(--grid);
		box-sizing: border-box;
		background: var(--site-surface, #08080c);
	}

	.ui-memory__head,
	.ui-memory__foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 12px 18px;
		min-height: var(--grid);
	}

	.ui-memory__board {
		display: grid;
		grid-template-columns: repeat(4, calc(var(--grid) * 2));
		grid-auto-rows: calc(var(--grid) * 2);
		margin: 0 auto;
	}

	.ui-memory__tile {
		display: flex;
		align-items: center;
		justify-content: center;
		width: calc(var(--grid) * 2);
		height: calc(var(--grid) * 2);
		padding: 0;
		border: 0;
		border-radius: 0;
		background-color: var(--site-ink, #050508);
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect x='8' y='11' width='8' height='2' fill='%23ff3b30' fill-opacity='.55'/%3E%3C/svg%3E");
		background-size: var(--grid) var(--grid);
		color: var(--site-live, #ff3b30);
		font-size: 22px;
		line-height: 1;
		cursor: pointer;
		outline: 1px solid color-mix(in srgb, var(--site-text, #f7f5ee) 12%, transparent);
		transition:
			background-color 120ms linear,
			color 120ms linear;
	}

	.ui-memory__tile:hover,
	.ui-memory__tile:focus-visible {
		background-color: var(--site-live, #ff3b30);
		color: var(--site-ink, #050508);
		outline: none;
	}

	.ui-memory__tile.is-open {
		background-image: none;
		background-color: var(--site-bg, #050508);
		color: var(--site-text, #f7f5ee);
	}

	.ui-memory__tile.is-found {
		background-color: color-mix(in srgb, var(--site-live, #ff3b30) 16%, var(--site-bg, #050508));
		color: var(--site-live, #ff3b30);
	}

	@media (max-width: 760px) {
		.ui-memory__board {
			grid-template-columns: repeat(4, var(--grid));
			grid-auto-rows: var(--grid);
			justify-content: center;
		}

		.ui-memory__tile {
			width: var(--grid);
			height: var(--grid);
			font-size: 13px;
		}
	}
</style>

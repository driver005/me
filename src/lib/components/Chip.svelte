<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		href,
		onclick,
		active = false,
		tone = 'default',
		children
	}: {
		href?: string;
		onclick?: () => void;
		active?: boolean;
		tone?: 'default' | 'live' | 'muted';
		children?: Snippet;
	} = $props();
</script>

{#if href}
	<a class="ui-chip ui-chip--{tone}" class:is-active={active} {href}>{@render children?.()}</a>
{:else if onclick}
	<button type="button" class="ui-chip ui-chip--{tone}" class:is-active={active} {onclick}>{@render children?.()}</button>
{:else}
	<span class="ui-chip ui-chip--{tone}" class:is-active={active}>{@render children?.()}</span>
{/if}

<style>
	.ui-chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: var(--grid, 24px);
		padding: 0 8px;
		box-sizing: border-box;
		border: 0;
		border-radius: 0;
		background: var(--field-surface, #08080c);
		color: var(--field-live, #ff3b30);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 10px;
		letter-spacing: 0.08em;
		line-height: var(--grid, 24px);
		text-decoration: none;
		text-transform: uppercase;
		white-space: nowrap;
		cursor: default;
	}

	button.ui-chip,
	a.ui-chip {
		cursor: pointer;
	}

	.ui-chip:hover,
	.ui-chip:focus-visible {
		background: var(--field-live, #ff3b30);
		color: var(--field-ink, #050508);
		outline: none;
	}

	.ui-chip.is-active {
		background: var(--field-live, #ff3b30);
		color: var(--field-ink, #050508);
	}

	.ui-chip--muted {
		color: color-mix(in srgb, var(--field-text, #f7f5ee) 58%, transparent);
	}

	.ui-chip--live {
		color: var(--field-live, #ff3b30);
	}
</style>

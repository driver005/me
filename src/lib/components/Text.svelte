<script lang="ts">
	import type { Snippet } from 'svelte';
	import { GRID_SIZE } from '$lib/design/grid';
	import type { HTMLAttributes } from 'svelte/elements';

	type Props = HTMLAttributes<HTMLElement> & {
		tag?: keyof HTMLElementTagNameMap;
		variant?: 'label' | 'caption' | 'body' | 'meta';
		tone?: 'default' | 'muted' | 'red' | 'ok' | 'error';
		children?: Snippet;
	};

	let { tag = 'span', variant = 'label', tone = 'default', children, ...rest }: Props = $props();
</script>

<svelte:element this={tag} class="field-text field-text--{variant} field-text--{tone}" style={`--grid:${GRID_SIZE}px`} {...rest}>
	{@render children?.()}
</svelte:element>

<style>
	.field-text {
		display: block;
		margin: 0;
		color: var(--field-text-color, var(--field-text, #f7f5ee));
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 12px;
		font-weight: 400;
		letter-spacing: 0.02em;
		line-height: var(--grid);
	}

	.field-text--meta {
		font-size: 10px;
		letter-spacing: 0.1em;
		line-height: var(--grid);
		text-transform: uppercase;
	}

	.field-text--body {
		font-size: 12px;
		letter-spacing: 0.02em;
		line-height: var(--grid);
	}

	.field-text--caption {
		display: block;
		font-size: 12px;
		letter-spacing: 0.02em;
		line-height: var(--grid);
	}

	.field-text--muted {
		color: color-mix(in srgb, var(--field-text-color, var(--field-text, #f7f5ee)) 68%, transparent);
	}

	.field-text--red {
		color: var(--field-live, #ff3b30);
	}

	.field-text--ok {
		color: var(--field-text-color, #9ee6b1);
	}

	.field-text--error {
		color: var(--field-live, #ff3b30);
	}
</style>

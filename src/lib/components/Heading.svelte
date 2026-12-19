<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		level = 1,
		size = 'title',
		children,
		...rest
	}: HTMLAttributes<HTMLElement> & {
		level?: 1 | 2 | 3;
		size?: 'display' | 'title' | 'section';
		children?: Snippet;
	} = $props();
</script>

<svelte:element this={`h${level}`} class="ui-heading ui-heading--{size}" {...rest}>
	{@render children?.()}
</svelte:element>

<style>
	.ui-heading {
		margin: 0;
		color: var(--field-text, #f7f5ee);
		font-family: 'Cabinet Grotesk', 'Helvetica Neue', sans-serif;
		font-weight: 900;
		letter-spacing: -0.045em;
		line-height: calc(var(--grid, 24px) * 4);
	}

	.ui-heading--display {
		font-size: clamp(54px, 7vw, 96px);
		line-height: calc(var(--grid, 24px) * 4);
		letter-spacing: -0.055em;
	}

	.ui-heading--title {
		font-size: clamp(42px, 5vw, 72px);
		line-height: calc(var(--grid, 24px) * 3);
	}

	.ui-heading--section {
		font-size: clamp(26px, 3vw, 36px);
		line-height: calc(var(--grid, 24px) * 2);
		letter-spacing: -0.03em;
	}

	@media (max-width: 760px) {
		.ui-heading--display {
			line-height: calc(var(--grid, 24px) * 3);
		}

		.ui-heading--title {
			line-height: calc(var(--grid, 24px) * 2);
		}
	}
</style>

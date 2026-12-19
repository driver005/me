<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes } from 'svelte/elements';

	let {
		href,
		direction = 'back',
		underline = false,
		external = false,
		tone = 'default',
		children,
		...rest
	}: Omit<HTMLAnchorAttributes, 'href'> & {
		href: string;
		direction?: 'back' | 'next';
		underline?: boolean;
		external?: boolean;
		tone?: 'default' | 'muted' | 'live';
		children?: Snippet;
	} = $props();
</script>

<a
	class="ui-link ui-link--{tone}"
	class:is-underline={underline}
	class:is-next={direction === 'next'}
	{href}
	target={external ? '_blank' : undefined}
	rel={external ? 'noopener noreferrer' : undefined}
	{...rest}
>
	{#if direction === 'back'}<span class="ui-link__cell" aria-hidden="true"></span>{/if}
	<span class="ui-link__label">{@render children?.()}</span>
	{#if direction === 'next'}<span class="ui-link__cell" aria-hidden="true"></span>{/if}
</a>

<style>
	.ui-link {
		--link-color: var(--field-text, #f7f5ee);
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: var(--grid, 24px);
		color: var(--link-color);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.1em;
		line-height: var(--grid, 24px);
		text-decoration: none;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.ui-link__cell {
		position: relative;
		display: block;
		flex: 0 0 auto;
		width: var(--grid, 24px);
		height: var(--grid, 24px);
		background: var(--field-ink, #050508);
		transition: background-color 90ms linear;
	}

	.ui-link__cell::before,
	.ui-link__cell::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 50%;
		transform: translate(-50%, -50%);
		background: var(--field-live, #ff3b30);
		transition: width 90ms linear, height 90ms linear, background-color 90ms linear;
	}

	.ui-link__cell::before {
		width: 8px;
		height: 2px;
	}

	.ui-link__cell::after {
		width: 2px;
		height: 0;
	}

	.ui-link__label {
		display: inline-block;
		transition: color 90ms linear;
	}

	.ui-link.is-underline .ui-link__label {
		text-decoration: underline;
		text-underline-offset: 4px;
	}

	.ui-link:hover .ui-link__cell,
	.ui-link:focus-visible .ui-link__cell {
		background: var(--field-live, #ff3b30);
	}

	.ui-link:hover .ui-link__cell::before,
	.ui-link:focus-visible .ui-link__cell::before {
		width: 2px;
		height: 10px;
		background: var(--field-ink, #050508);
	}

	.ui-link:hover .ui-link__cell::after,
	.ui-link:focus-visible .ui-link__cell::after {
		width: 10px;
		height: 2px;
		background: var(--field-ink, #050508);
	}

	.ui-link:hover .ui-link__label,
	.ui-link:focus-visible .ui-link__label {
		color: var(--field-live, #ff3b30);
	}

	.ui-link--muted {
		--link-color: color-mix(in srgb, var(--field-text, #f7f5ee) 68%, transparent);
	}

	.ui-link--live {
		--link-color: var(--field-live, #ff3b30);
	}

	.ui-link--live:hover .ui-link__label,
	.ui-link--live:focus-visible .ui-link__label {
		color: var(--field-text, #f7f5ee);
	}

	.ui-link:focus-visible {
		outline: 1px dotted var(--field-live, #ff3b30);
		outline-offset: 4px;
	}
</style>

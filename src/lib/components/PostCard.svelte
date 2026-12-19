<script lang="ts">
	import type { Snippet } from 'svelte';
	import Chip from './Chip.svelte';
	import Cover from './Cover.svelte';
	import Corners from './Corners.svelte';
	import Heading from './Heading.svelte';
	import Text from './Text.svelte';
	import { GRID_SIZE } from '$lib/design/grid';

	let {
		href,
		title,
		description = '',
		dateLabel = '',
		tags = [],
		cover = '',
		index,
		featured = false
	}: {
		href: string;
		title: string;
		description?: string;
		dateLabel?: string;
		tags?: string[];
		cover?: string;
		index?: number;
		featured?: boolean;
	} = $props();

	const categoryHref = (tag: string) => `/blog/categories/${encodeURIComponent(tag)}`;
</script>

<article class="ui-post-card" class:is-featured={featured} style={`--grid:${GRID_SIZE}px`}>
	<Corners size={GRID_SIZE} />
	<div class="ui-post-card__inner">
		{#if cover}
			<a class="ui-post-card__cover" {href} aria-label={title} tabindex="-1">
				<Cover src={cover} ratio={featured ? '41 / 20' : '2 / 1'} mobileRatio="2 / 1" />
			</a>
		{/if}
		<div class="ui-post-card__body">
			<div class="ui-post-card__meta">
				{#if index !== undefined}<Text variant="meta" tone="red">{String(index + 1).padStart(2, '0')}</Text>{/if}
				{#if dateLabel}<Text variant="meta" tone="muted">{dateLabel}</Text>{/if}
				{#each tags.slice(0, 3) as tag (tag)}
					<Chip href={categoryHref(tag)} tone="muted">{tag}</Chip>
				{/each}
			</div>
			<a class="ui-post-card__title-link" {href}>
				<Heading level={2} size={featured ? 'title' : 'section'}>{title}</Heading>
			</a>
			{#if description}<Text variant="body" tone="muted">{description}</Text>{/if}
			<a class="ui-post-card__more" {href}>Read note</a>
		</div>
	</div>
</article>

<style>
	.ui-post-card {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		position: relative;
		min-width: 0;
		background: var(--site-bg, #050508);
	}

	.ui-post-card__inner {
		display: flex;
		flex-direction: column;
		gap: 0;
		padding: var(--grid);
		color: inherit;
	}

	.ui-post-card__cover {
		display: block;
		color: inherit;
		text-decoration: none;
	}

	.ui-post-card__cover :global(.ui-cover) {
		padding: 0;
		background: transparent;
	}

	.ui-post-card__cover {
		margin-bottom: var(--grid);
	}

	.ui-post-card__body {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0;
		padding: 0;
	}

	.ui-post-card__title-link {
		display: block;
		color: inherit;
		text-decoration: none;
	}

	.ui-post-card__body :global(.field-text--body) {
		display: block;
		margin-top: var(--grid);
	}

	.ui-post-card__meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 8px;
		min-height: var(--grid);
		margin-bottom: var(--grid);
	}

	.ui-post-card__more {
		display: inline-block;
		margin-top: var(--grid);
		color: var(--field-live, #ff3b30);
		font-family: 'JetBrains Mono', ui-monospace, monospace;
		font-size: 11px;
		letter-spacing: 0.1em;
		line-height: var(--grid);
		text-decoration: none;
		text-transform: uppercase;
	}

	.ui-post-card:hover .ui-post-card__more,
	.ui-post-card__more:focus-visible {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.ui-post-card__cover:focus-visible,
	.ui-post-card__title-link:focus-visible,
	.ui-post-card__more:focus-visible {
		outline: 1px dotted var(--field-live, #ff3b30);
		outline-offset: -3px;
	}

	.ui-post-card :global(.ui-cover) {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
	}
</style>

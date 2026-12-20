<script lang="ts">
	import Chip from './Chip.svelte';
	import Corners from './Corners.svelte';
	import Cover from './Cover.svelte';
	import Heading from './Heading.svelte';
	import Link from './Link.svelte';
	import Text from './Text.svelte';
	import { GRID_SIZE } from '$lib/design/grid';

	let {
		href,
		title,
		description = '',
		index,
		year = '',
		category = '',
		cover = '',
		externalHref = ''
	}: {
		href: string;
		title: string;
		description?: string;
		index?: number;
		year?: string;
		category?: string;
		cover?: string;
		externalHref?: string;
	} = $props();
</script>

<article class="work-card field-field-bg" style={`--grid:${GRID_SIZE}px`}>
	<Corners size={GRID_SIZE} />
	{#if cover}
		<a class="work-card__cover" {href} aria-label={title} tabindex="-1">
			<Cover src={cover} alt={`${title} preview`} ratio="3 / 4" mobileRatio="3 / 4" />
		</a>
	{/if}
	<div class="work-card__body">
		<div class="work-card__meta">
			{#if index !== undefined}<Text variant="meta" tone="red">{String(index + 1).padStart(2, '0')}</Text>{/if}
			{#if year}<Text variant="meta" tone="muted">{year}</Text>{/if}
			{#if category}<Chip tone="muted">{category}</Chip>{/if}
		</div>
		<a class="work-card__title" {href}>
			<Heading level={2} size="section">{title}</Heading>
		</a>
		{#if description}
			<Text tag="p" variant="body" tone="muted">{description}</Text>
		{/if}
		<div class="work-card__links">
			<Link {href} direction="next">View project</Link>
			{#if externalHref}
				<Link href={externalHref} external direction="next" tone="muted">Visit</Link>
			{/if}
		</div>
	</div>
</article>

<style>
	.work-card {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		min-width: 0;
		padding: var(--grid);
		box-sizing: border-box;
		background: var(--site-surface, #08080c);
	}

	.work-card__cover {
		display: block;
		color: inherit;
		text-decoration: none;
	}

	.work-card__cover :global(.ui-cover__mid img) {
		object-position: center 18%;
	}

	.work-card__body {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--grid);
		min-width: 0;
	}

	.work-card__meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 8px;
		min-height: var(--grid);
	}

	.work-card__title {
		display: block;
		color: inherit;
		text-decoration: none;
	}

	.work-card__title:hover :global(.ui-heading),
	.work-card__title:focus-visible :global(.ui-heading) {
		color: var(--field-live, #ff3b30);
	}

	.work-card__links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 18px;
	}

	.work-card__cover:focus-visible,
	.work-card__title:focus-visible {
		outline: 1px dotted var(--field-live, #ff3b30);
		outline-offset: 4px;
	}
</style>

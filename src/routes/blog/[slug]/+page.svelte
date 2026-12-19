<script lang="ts">
	import type { PageData } from './$types';
	import Chip from '$lib/components/Chip.svelte';
	import Corners from '$lib/components/Corners.svelte';
	import Cover from '$lib/components/Cover.svelte';
	import GridBackdrop from '$lib/components/GridBackdrop.svelte';
	import Heading from '$lib/components/Heading.svelte';
	import Link from '$lib/components/Link.svelte';
	import PageBar from '$lib/components/PageBar.svelte';
	import Prose from '$lib/components/Prose.svelte';
	import Stripe from '$lib/components/Stripe.svelte';
	import Text from '$lib/components/Text.svelte';
	import { GRID_SIZE } from '$lib/design/grid';

	let { data }: { data: PageData } = $props();
	let Content = $derived(data.component);
</script>

<svelte:head>
	<title>{data.post.title} — Notes — Adrián Fernández</title>
	<meta name="description" content={data.post.description} />
</svelte:head>

<div class="post-page" style={`--grid:${GRID_SIZE}px`}>
	<GridBackdrop anchorSelector=".post-inner" />
	<div class="post-inner">
		<PageBar tag="header">
			<Link href="/blog" tone="muted" direction="back">All notes</Link>
			<nav class="post-nav" aria-label="Site navigation">
				<Link href="/works" tone="muted">Work</Link>
				<Link href="/" tone="muted">Home</Link>
			</nav>
		</PageBar>

		<main class="post-main">
			<Corners size={GRID_SIZE} />
			<article>
				<header class="post-head">
					<div class="post-meta-row">
						<Text variant="meta" tone="red">{data.post.dateLabel || 'Note'}</Text>
						{#each data.post.tags as tag (tag)}
							<Chip href={`/blog/categories/${encodeURIComponent(tag)}`} tone="muted">{tag}</Chip>
						{/each}
					</div>
					<Heading level={1} size="title">{data.post.title}</Heading>
					{#if data.post.description}
						<Text variant="body" tone="muted">{data.post.description}</Text>
					{/if}
				</header>

				{#if data.post.cover}
					<div class="post-cover">
						<Cover src={data.post.cover} ratio="2 / 1" />
					</div>
				{/if}

				<div class="post-divider">
					<Stripe count={40} size={GRID_SIZE} label="Field divider" />
				</div>

				<Prose>
					<Content />
				</Prose>
			</article>
		</main>

		<PageBar tag="footer" class="post-footer">
			<Link href="/blog" tone="live" direction="back">All notes</Link>
			<Link href="/" tone="muted">Home</Link>
		</PageBar>
	</div>
</div>

<style>
	:global(html),
	:global(body) {
		margin: 0;
	}

	.post-page {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		position: relative;
		min-height: 100svh;
		background: var(--site-bg, #050508);
		color: var(--site-text, #f7f5ee);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		-webkit-font-smoothing: antialiased;
	}

	.post-inner {
		position: relative;
		z-index: 2;
		width: calc(var(--grid) * 40);
		max-width: 100%;
		margin: 0 auto;
		padding: var(--grid);
		box-sizing: border-box;
	}

	.post-nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0 18px;
	}

	main {
		margin-top: calc(var(--grid) * 2);
	}

	.post-main {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		position: relative;
		padding: var(--grid);
		box-sizing: border-box;
		background: var(--site-bg, #050508);
	}

	.post-head {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--grid);
	}

	.post-head :global(.field-text--body) {
		display: block;
	}

	.post-meta-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 8px;
		min-height: var(--grid);
	}

	.post-cover {
		margin-top: var(--grid);
	}

	.post-divider {
		width: calc(100% + var(--grid) * 4);
		margin: var(--grid) calc(var(--grid) * -2);
	}

	.post-main :global(.ui-prose) {
		margin-top: 0;
	}

	@media (max-width: 1040px) {
		.post-inner {
			width: calc(var(--grid) * 36);
		}
	}

	@media (max-width: 920px) {
		.post-inner {
			width: calc(var(--grid) * 30);
		}
	}

	@media (max-width: 760px) {
		.post-inner {
			width: calc(var(--grid) * 14);
		}
	}
</style>

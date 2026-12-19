<script lang="ts">
	import type { PageData } from './$types';
	import Chip from '$lib/components/Chip.svelte';
	import Corners from '$lib/components/Corners.svelte';
	import Glyph from '$lib/components/Glyph.svelte';
	import GridBackdrop from '$lib/components/GridBackdrop.svelte';
	import Heading from '$lib/components/Heading.svelte';
	import Input from '$lib/components/Input.svelte';
	import Link from '$lib/components/Link.svelte';
	import PageBar from '$lib/components/PageBar.svelte';
	import PostCard from '$lib/components/PostCard.svelte';
	import Text from '$lib/components/Text.svelte';
	import { GRID_SIZE } from '$lib/design/grid';

	let { data }: { data: PageData } = $props();
	let query = $state('');
	let activeTag = $state('all');

	const categories = $derived.by(() => {
		const counts = new Map<string, number>();
		for (const post of data.posts) {
			for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
		}
		return [...counts.entries()]
			.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
			.map(([tag, count]) => ({ tag, count }));
	});

	const visibleCategories = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return categories;
		return categories.filter((category) => category.tag.toLowerCase().includes(q));
	});

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return data.posts.filter((post) => {
			const hasCategory = activeTag === 'all' || post.tags.includes(activeTag);
			if (!hasCategory) return false;
			if (!q) return true;
			return `${post.title} ${post.description} ${post.tags.join(' ')}`.toLowerCase().includes(q);
		});
	});
</script>

<svelte:head>
	<title>Topics — Notes — Adrián Fernández</title>
	<meta name="description" content="Browse blog notes by topic and search by category." />
</svelte:head>

<div class="categories-page" style={`--grid:${GRID_SIZE}px`}>
	<GridBackdrop anchorSelector=".categories-inner" />
	<div class="categories-inner">
		<PageBar tag="header">
			<Link href="/blog" tone="muted" direction="back">Notes</Link>
			<Text variant="meta" tone="muted">Browse by category</Text>
			<nav class="categories-nav" aria-label="Blog navigation">
				<Link href="/" tone="muted" direction="back">Home</Link>
				<Link href="/write" tone="muted">Write</Link>
			</nav>
		</PageBar>

		<main>
			<section class="categories-hero" aria-labelledby="categories-title">
				<div class="categories-mobile-title">
					<Corners size={GRID_SIZE} />
					<Heading level={1} size="display">Topics.</Heading>
				</div>
				<div class="categories-wordmark">
					<Glyph text="TOPICS" cell={GRID_SIZE} label="Topics" />
				</div>
				<h1 id="categories-title" class="sr-only">Topics</h1>
			</section>

			<section class="categories-controls" aria-label="Category filter">
				<Corners size={GRID_SIZE} />
				<Input label="Search category" type="search" bind:value={query} placeholder="design, canvas, sveltekit…" />
				<div class="category-chips">
					<Chip onclick={() => (activeTag = 'all')} active={activeTag === 'all'}>
						All ({data.posts.length})
					</Chip>
					{#each visibleCategories as category (category.tag)}
						<Chip onclick={() => (activeTag = category.tag)} active={activeTag === category.tag}>
							{category.tag} ({category.count})
						</Chip>
					{/each}
				</div>
			</section>

			<section class="categories-list" aria-label="Filtered notes">
				{#if filtered.length}
					<div class="categories-grid">
						{#each filtered as post, index (post.slug)}
							<PostCard
								href={`/blog/${post.slug}`}
								title={post.title}
								description={post.description}
								dateLabel={post.dateLabel}
								tags={post.tags}
								cover={post.cover ?? ''}
								index={index}
							/>
						{/each}
					</div>
				{:else}
					<div class="categories-empty">
						<Text variant="body" tone="muted">No notes in this category.</Text>
					</div>
				{/if}
			</section>
		</main>

		<PageBar tag="footer" class="categories-footer">
			<Link href="/blog" tone="muted" direction="back">All notes</Link>
			<Link href="/write" tone="muted" direction="next">Write a note</Link>
		</PageBar>
	</div>
</div>

<style>
	:global(html),
	:global(body) {
		margin: 0;
	}

	.categories-page {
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

	.categories-inner {
		position: relative;
		z-index: 2;
		width: calc(var(--grid) * 47);
		max-width: 100%;
		margin: 0 auto;
		padding: var(--grid);
		box-sizing: border-box;
	}

	.categories-nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0 18px;
	}

	main {
		margin-top: calc(var(--grid) * 2);
	}

	.categories-hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: calc(var(--grid) * 2);
		padding: calc(var(--grid) * 2) 0 calc(var(--grid) * 3);
	}

	.categories-wordmark {
		display: flex;
		justify-content: center;
		width: 100%;
		user-select: none;
	}

	.categories-mobile-title {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		position: relative;
		display: none;
		width: 100%;
		box-sizing: border-box;
		padding: var(--grid);
		background: var(--site-bg, #050508);
	}

	.categories-controls {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--grid);
		padding: var(--grid);
		box-sizing: border-box;
		background: var(--site-bg, #050508);
	}

	.categories-controls :global(.field-input) {
		width: 100%;
	}

	.category-chips {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 8px;
	}

	.categories-list {
		margin-top: var(--grid);
	}

	.categories-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--grid);
	}

	.categories-empty {
		padding: var(--grid) 0;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	@media (max-width: 1180px) {
		.categories-inner {
			width: calc(var(--grid) * 35);
		}
	}

	@media (max-width: 880px) {
		.categories-inner {
			width: calc(var(--grid) * 31);
		}
	}

	@media (max-width: 760px) {
		.categories-inner {
			width: calc(var(--grid) * 14);
		}

		.categories-wordmark {
			display: none;
		}

		.categories-mobile-title {
			display: block;
		}

		.categories-grid {
			grid-template-columns: 1fr;
		}
	}
</style>

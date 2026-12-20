<script lang="ts">
	import type { BlogPostSummary } from '$lib/types';
	import { LEGAL_LINKS } from '$lib/pages/legal/data';
	import Chip from '$lib/components/Chip.svelte';
	import GridBackdrop from '$lib/components/GridBackdrop.svelte';
	import Link from '$lib/components/Link.svelte';
	import PageBar from '$lib/components/PageBar.svelte';
	import PostCard from '$lib/components/PostCard.svelte';
	import Text from '$lib/components/Text.svelte';
	import { GRID_SIZE } from '$lib/design/grid';

	let { posts }: { posts: BlogPostSummary[] } = $props();
	const featured = $derived(posts[0]);
	const rest = $derived(posts.slice(1));
</script>

<div class="blog-page" style={`--grid:${GRID_SIZE}px`}>
	<GridBackdrop anchorSelector=".blog-inner" />
	<div class="blog-inner">
		<main>
			<section class="blog-list" aria-label="Notes">
				{#if featured}
					<PostCard
						href={`/blog/${featured.slug}`}
						title={featured.title}
						description={featured.description}
						dateLabel={featured.dateLabel}
						tags={featured.tags}
						cover={featured.cover ?? ''}
						index={0}
						featured
					/>
					{#if rest.length}
						<div class="blog-grid">
							{#each rest as post, index (post.slug)}
								<PostCard
									href={`/blog/${post.slug}`}
									title={post.title}
									description={post.description}
									dateLabel={post.dateLabel}
									tags={post.tags}
									cover={post.cover ?? ''}
									index={index + 1}
								/>
							{/each}
						</div>
					{/if}
				{:else}
					<div class="blog-empty">
						<Text variant="body" tone="muted">No notes yet.</Text>
					</div>
				{/if}
			</section>
		</main>

		<PageBar tag="footer" class="blog-footer">
			<Chip tone="live">Adrián Fernández — Writing</Chip>
			<nav class="blog-nav" aria-label="Footer navigation">
				<Link href="/" tone="muted">Home</Link>
				<Link href="/works" tone="muted">Work</Link>
				<Link href="/blog/categories" tone="muted">Categories</Link>
				<Link href="/write" tone="muted">Write</Link>
				{#each LEGAL_LINKS as link (link.href)}
					<Link href={link.href} tone="muted">{link.label}</Link>
				{/each}
			</nav>
		</PageBar>
	</div>
</div>

<style>
	:global(html),
	:global(body) {
		margin: 0;
	}

	.blog-page {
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

	.blog-inner {
		position: relative;
		z-index: 2;
		width: calc(var(--grid) * 47);
		max-width: 100%;
		margin: 0 auto;
		padding: var(--grid);
		box-sizing: border-box;
	}

	.blog-nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 18px;
	}

	.blog-list {
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		margin-top: calc(var(--grid) * 2);
	}

	.blog-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--grid);
	}

	.blog-empty {
		padding: var(--grid) 0;
	}

	@media (max-width: 1180px) {
		.blog-inner {
			width: calc(var(--grid) * 35);
		}
	}

	@media (max-width: 880px) {
		.blog-inner {
			width: calc(var(--grid) * 31);
		}
	}

	@media (max-width: 760px) {
		.blog-inner {
			width: calc(var(--grid) * 14);
		}

		.blog-grid {
			grid-template-columns: 1fr;
		}
	}
</style>

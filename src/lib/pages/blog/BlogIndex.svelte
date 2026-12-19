<script lang="ts">
	import type { BlogPostSummary } from '$lib/types';
	import { LEGAL_LINKS } from '$lib/pages/legal/data';
	import Chip from '$lib/components/Chip.svelte';
	import Corners from '$lib/components/Corners.svelte';
	import Heading from '$lib/components/Heading.svelte';
	import GridBackdrop from '$lib/components/GridBackdrop.svelte';
	import Input from '$lib/components/Input.svelte';
	import Link from '$lib/components/Link.svelte';
	import PageBar from '$lib/components/PageBar.svelte';
	import PostCard from '$lib/components/PostCard.svelte';
	import Stripe from '$lib/components/Stripe.svelte';
	import Text from '$lib/components/Text.svelte';
	import { GRID_SIZE } from '$lib/design/grid';

	let { posts }: { posts: BlogPostSummary[] } = $props();
	let query = $state('');

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return posts;
		return posts.filter((post) =>
			`${post.title} ${post.description} ${post.tags.join(' ')}`.toLowerCase().includes(q)
		);
	});
	const featured = $derived(filtered[0]);
	const rest = $derived(filtered.slice(1));
</script>

<div class="blog-page" style={`--grid:${GRID_SIZE}px`}>
	<GridBackdrop anchorSelector=".blog-inner" />
	<div class="blog-inner">
		<main>
			<section class="blog-tools" aria-labelledby="blog-title">
				<Corners size={GRID_SIZE} />
				<div class="blog-tools-head">
					<Heading level={1} size="section" id="blog-title">Notes.</Heading>
					<nav class="blog-nav" aria-label="Blog navigation">
						<Link href="/works" tone="muted">Work</Link>
						<Link href="/blog/categories" tone="muted">Categories</Link>
						<Link href="/write" tone="muted">Write</Link>
					</nav>
				</div>
				<Text variant="body" tone="muted">
					Notes on frontends, canvas experiments, systems and building small tools. Written in Markdown,
					compiled at build time.
				</Text>
				<Stripe count={24} size={GRID_SIZE} label="Field divider" />
				<Input label="Search notes" type="search" bind:value={query} placeholder="title, tag, topic…" />
			</section>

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
						<Text variant="body" tone="muted">No notes match “{query}”.</Text>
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

	.blog-tools {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--grid);
		width: 100%;
		box-sizing: border-box;
		padding: var(--grid);
		background: var(--site-bg, #050508);
	}

	.blog-tools-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0 22px;
		width: 100%;
		min-height: var(--grid);
	}

	.blog-tools :global(.field-text--body) {
		display: block;
		width: 100%;
	}

	.blog-tools :global(.field-input) {
		width: 100%;
	}

	.blog-tools :global(.field-stripe) {
		width: calc(100% + var(--grid) * 2);
		margin-inline: calc(var(--grid) * -1);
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

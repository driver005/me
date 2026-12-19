<script lang="ts">
	import type { PageData } from './$types';
	import Corners from '$lib/components/Corners.svelte';
	import Glyph from '$lib/components/Glyph.svelte';
	import GridBackdrop from '$lib/components/GridBackdrop.svelte';
	import Heading from '$lib/components/Heading.svelte';
	import Link from '$lib/components/Link.svelte';
	import PageBar from '$lib/components/PageBar.svelte';
	import PostCard from '$lib/components/PostCard.svelte';
	import { GRID_SIZE } from '$lib/design/grid';
	import { textToPattern } from '$lib/design/char-grid';

	let { data }: { data: PageData } = $props();

	const MAX_GLYPH_COLS = 45;
	const glyphText = $derived.by(() => {
		const text = data.tag.toUpperCase();
		if (textToPattern(text).cols <= MAX_GLYPH_COLS) return text;
		const chars = [...text];
		let best = text;
		let bestScore = Number.POSITIVE_INFINITY;
		for (let index = 1; index < chars.length; index += 1) {
			const first = chars.slice(0, index).join('');
			const second = chars.slice(index).join('');
			const firstCols = textToPattern(first).cols;
			const secondCols = textToPattern(second).cols;
			if (firstCols > MAX_GLYPH_COLS || secondCols > MAX_GLYPH_COLS) continue;
			const score = Math.max(firstCols, secondCols);
			if (score < bestScore) {
				bestScore = score;
				best = `${first}\n${second}`;
			}
		}
		return best;
	});
</script>

<svelte:head>
	<title>{data.tag} — Topics — Notes — Adrián Fernández</title>
	<meta name="description" content={`Notes tagged ${data.tag}.`} />
</svelte:head>

<div class="tag-page" style={`--grid:${GRID_SIZE}px`}>
	<GridBackdrop anchorSelector=".tag-inner" />
	<div class="tag-inner">
		<PageBar tag="header">
			<Link href="/blog/categories" tone="muted" direction="back">Topics</Link>
			<nav class="tag-nav" aria-label="Blog navigation">
				<Link href="/blog" tone="muted" direction="back">All notes</Link>
				<Link href="/write" tone="muted">Write</Link>
			</nav>
		</PageBar>

		<main>
			<section class="tag-hero" aria-labelledby="tag-title">
				<div class="tag-mobile-title">
					<Corners size={GRID_SIZE} />
					<Heading level={1} size="display">{data.tag}</Heading>
				</div>
				<h1 id="tag-title" class="sr-only">{data.tag}</h1>
				<div class="tag-wordmark">
					<Glyph text={glyphText} cell={GRID_SIZE} label={data.tag} />
				</div>
			</section>

			<section class="tag-list" aria-label="Notes in category">
				<div class="tag-grid">
					{#each data.posts as post, index (post.slug)}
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
			</section>
		</main>

		<PageBar tag="footer" class="tag-footer">
			<Link href="/blog/categories" tone="muted" direction="back">All topics</Link>
			<Link href="/blog" tone="muted" direction="next">Read notes</Link>
		</PageBar>
	</div>
</div>

<style>
	:global(html),
	:global(body) {
		margin: 0;
	}

	.tag-page {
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

	.tag-inner {
		position: relative;
		z-index: 2;
		width: calc(var(--grid) * 47);
		max-width: 100%;
		margin: 0 auto;
		padding: var(--grid);
		box-sizing: border-box;
	}

	.tag-nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0 18px;
	}

	main {
		margin-top: calc(var(--grid) * 2);
	}

	.tag-hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: calc(var(--grid) * 2);
		padding: calc(var(--grid) * 2) 0 calc(var(--grid) * 3);
	}

	.tag-mobile-title {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		position: relative;
		display: none;
		width: 100%;
		box-sizing: border-box;
		padding: var(--grid);
		background: var(--site-bg, #050508);
	}

	.tag-wordmark {
		display: flex;
		justify-content: center;
		width: 100%;
		user-select: none;
	}

	.tag-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--grid);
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
		.tag-inner {
			width: calc(var(--grid) * 35);
		}
	}

	@media (max-width: 880px) {
		.tag-inner {
			width: calc(var(--grid) * 31);
		}
	}

	@media (max-width: 760px) {
		.tag-inner {
			width: calc(var(--grid) * 14);
		}

			.tag-wordmark {
			display: none;
		}

		.tag-mobile-title {
			display: block;
			overflow-wrap: anywhere;
		}

		.tag-grid {
			grid-template-columns: 1fr;
		}
	}
</style>

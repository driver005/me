<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import Cell from '$lib/components/Cell.svelte';
	import Corners from '$lib/components/Corners.svelte';
	import Cover from '$lib/components/Cover.svelte';
	import GridBackdrop from '$lib/components/GridBackdrop.svelte';
	import Heading from '$lib/components/Heading.svelte';
	import Link from '$lib/components/Link.svelte';
	import PageBar from '$lib/components/PageBar.svelte';
	import PostCard from '$lib/components/PostCard.svelte';
	import Text from '$lib/components/Text.svelte';
	import WorkGridImage from '$lib/components/WorkGridImage.svelte';
	import { GRID_SIZE } from '$lib/design/grid';
	import { fetchBlogPosts, type BlogPost } from '$lib/pages/blog/feed';
	import { LEGAL_LINKS } from '$lib/pages/legal/data';
	import { WORK_CARD_NOTES, WORK_PATTERNS, workDisplayName as displayName, works } from '$lib/pages/works/data';
	import { WORK_PROJECTS } from '$lib/three/data';

	const slug = $derived(page.params.slug ?? '');
	const index = $derived(works.findIndex((work) => work.title === slug));
	const work = $derived(index >= 0 ? works[index] : null);
	const project = $derived(work ? WORK_PROJECTS[work.title] : null);
	const nextWork = $derived(work ? works[(index + 1) % works.length] : null);
	const total = String(works.length).padStart(2, '0');

	let posts = $state<BlogPost[]>([]);
	let postsLoading = $state(true);
	let postsFailed = $state(false);

	type TrailCell = { id: number; x: number; y: number; revealY: number };
	let timelineEl: HTMLElement | undefined = $state();
	let trailCells = $state<TrailCell[]>([]);
	let trailHead = $state(0);
	let trailRaf = 0;
	let trailObserver: ResizeObserver | null = null;

	function updateTrail(): void {
		if (!timelineEl) {
			trailHead = 0;
			return;
		}
		const rect = timelineEl.getBoundingClientRect();
		const top = rect.top + window.scrollY;
		const focus = window.scrollY + window.innerHeight - GRID_SIZE;
		trailHead = Math.max(0, Math.min(rect.height, focus - top));
	}

	function buildTrail(): void {
		if (!timelineEl) return;
		const nodes = [...timelineEl.querySelectorAll<HTMLElement>('.story-node')];
		if (nodes.length < 2) {
			trailCells = [];
			return;
		}
		const base = timelineEl.getBoundingClientRect();
		const anchors = nodes.map((node) => {
			const r = node.getBoundingClientRect();
			return {
				x: r.left - base.left + r.width / 2 - GRID_SIZE / 2,
				y: r.top - base.top + r.height / 2
			};
		});
		const cells: TrailCell[] = [];
		let nextId = 0;
		const pushCell = (x: number, y: number, revealY = y) => {
			cells.push({ id: nextId++, x, y, revealY });
		};
		const addVertical = (x: number, fromY: number, toY: number) => {
			for (let y = fromY; y <= toY + 0.5; y += GRID_SIZE) {
				pushCell(x, y, y + GRID_SIZE / 2);
			}
		};
		const addHorizontal = (fromX: number, toX: number, y: number) => {
			const start = Math.min(fromX, toX);
			const end = Math.max(fromX, toX);
			for (let x = start; x <= end + 0.5; x += GRID_SIZE) {
				pushCell(x, y, y);
			}
		};

		let currentX = anchors[0]!.x;
		let currentY = anchors[0]!.y;
		for (let i = 1; i < anchors.length; i += 1) {
			const previous = anchors[i - 1]!;
			const next = anchors[i]!;
			const gapY = (previous.y + next.y) / 2;
			addVertical(currentX, currentY, gapY);
			addHorizontal(currentX, next.x, gapY);
			currentX = next.x;
			currentY = gapY + GRID_SIZE;
		}
		const last = anchors[anchors.length - 1]!;
		addVertical(currentX, currentY, last.y);

		trailCells = cells;
		updateTrail();
	}

	function requestTrailUpdate(): void {
		if (trailRaf) return;
		trailRaf = requestAnimationFrame(() => {
			trailRaf = 0;
			updateTrail();
		});
	}

	function requestTrailBuild(): void {
		if (trailRaf) cancelAnimationFrame(trailRaf);
		trailRaf = requestAnimationFrame(() => {
			trailRaf = 0;
			buildTrail();
		});
	}

	const facts = $derived.by(() => {
		if (!work) return [];
		return [
			{ label: 'Client', value: work.client },
			{ label: 'Type', value: work.category },
			{ label: 'Year', value: work.year },
			{ label: 'Index', value: `${String(index + 1).padStart(2, '0')} / ${total}` }
		];
	});

	const relatedPosts = $derived.by(() => {
		if (!work || !project) return [];
		const stop = new Set([
			'and', 'the', 'for', 'with', 'from', 'into', 'that', 'this', 'personal',
			'built', 'small', 'site', 'web', 'project', 'science', 'design', 'development'
		]);
		const tokens = `${displayName(work.title)} ${work.category} ${project.description}`
			.toLowerCase()
			.split(/[^a-z0-9+#]+/)
			.filter((token) => token.length > 2 && !stop.has(token));
		const scored = posts
			.map((post) => {
				const text = `${post.title} ${post.excerpt}`.toLowerCase();
				let score = 0;
				for (const token of new Set(tokens)) {
					if (text.includes(token)) score += 1;
				}
				return { post, score };
			})
			.filter((item) => item.score > 0)
			.sort((a, b) => b.score - a.score)
			.map((item) => item.post);
		return (scored.length ? scored : posts).slice(0, 2);
	});

	function domainFor(url: string): string {
		try {
			return new URL(url).hostname.replace(/^www\./, '');
		} catch {
			return url;
		}
	}

	onMount(() => {
		let cancelled = false;
		fetchBlogPosts()
			.then((latest) => {
				if (cancelled) return;
				posts = latest;
				postsFailed = false;
			})
			.catch(() => {
				if (!cancelled) postsFailed = true;
			})
			.finally(() => {
				if (!cancelled) postsLoading = false;
			});
		return () => {
			cancelled = true;
		};
	});

	onMount(() => {
		buildTrail();
		trailObserver = new ResizeObserver(() => requestTrailBuild());
		if (timelineEl) trailObserver.observe(timelineEl);
		window.addEventListener('scroll', requestTrailUpdate, { passive: true });
		window.addEventListener('resize', requestTrailBuild);
		window.addEventListener('load', requestTrailBuild);
		document.fonts?.ready.then(() => requestTrailBuild());
		return () => {
			if (trailRaf) cancelAnimationFrame(trailRaf);
			trailObserver?.disconnect();
			trailObserver = null;
			window.removeEventListener('scroll', requestTrailUpdate);
			window.removeEventListener('resize', requestTrailBuild);
			window.removeEventListener('load', requestTrailBuild);
		};
	});
</script>

<svelte:head>
	<title>{work ? `${displayName(work.title)} — Work — Adrián Fernández` : 'Work not found — Adrián Fernández'}</title>
	<meta name="description" content={project?.description ?? 'Selected work by Adrián Fernández.'} />
</svelte:head>

{#if work && project}
	<div class="work-page" style={`--grid:${GRID_SIZE}px`}>
		<GridBackdrop anchorSelector=".work-inner" />
		<div class="work-inner">
			<PageBar tag="header">
				<Link href="/works" tone="muted" direction="back">All work</Link>
				<Text variant="meta" tone="muted">
					(Work / {String(index + 1).padStart(2, '0')} / {total}) — {displayName(work.title)}
				</Text>
				<nav class="work-nav" aria-label="Work navigation">
					<Link href="/" tone="muted">Home</Link>
					<Link href="/blog" tone="muted">Notes</Link>
				</nav>
			</PageBar>

			<main>
				<section class="work-hero" aria-labelledby="work-title">
					<div class="work-hero__media">
						{#if WORK_PATTERNS[work.title]}
							<WorkGridImage
								pattern={WORK_PATTERNS[work.title]!}
								label={`${displayName(work.title)} field grid preview`}
								ratio="16 / 10"
								mobileRatio="4 / 5"
							/>
						{/if}
						<div class="work-hero__copy">
							<Corners size={GRID_SIZE} />
							<div class="work-hero__meta">
								<Text variant="meta" tone="red">{work.year}</Text>
								<Text variant="meta" tone="muted">{work.category}</Text>
								<Text variant="meta" tone="muted">{work.client}</Text>
							</div>
							<Heading id="work-title" level={1} size="title">{displayName(work.title)}</Heading>
							<Text tag="p" variant="body" tone="muted">
								{WORK_CARD_NOTES[work.title] ?? project.description}
							</Text>
							<div class="work-hero__links">
								<Link href={work.href} external direction="next">Visit {domainFor(work.href)}</Link>
							</div>
						</div>
					</div>
				</section>

				<section class="work-timeline" aria-label="Project story" bind:this={timelineEl}>
					<div class="work-timeline__trail" aria-hidden="true">
						{#each trailCells as cell (cell.id)}
							{#if cell.revealY <= trailHead}
								<span
									class="timeline-trail-cell"
									style={`transform:translate3d(${cell.x.toFixed(1)}px, ${(cell.y - GRID_SIZE / 2).toFixed(1)}px, 0)`}
								>
									<Cell plus size={GRID_SIZE} />
								</span>
							{/if}
						{/each}
					</div>

					<article class="story-row story-row--left">
						<span class="story-node" aria-hidden="true"><Cell plus size={GRID_SIZE} /></span>
						<div class="story-card story-meta">
							<Corners size={GRID_SIZE} />
							<Text variant="meta" tone="red">Project</Text>
							<div class="story-facts">
								{#each facts as fact (fact.label)}
									<div class="story-fact">
										<Text variant="meta" tone="muted">{fact.label}</Text>
										<Text variant="body">{fact.value}</Text>
									</div>
								{/each}
							</div>
							<Link href={work.href} external direction="next">Visit {domainFor(work.href)}</Link>
						</div>
						<figure class="story-art story-art--shot">
							<Cover
								src={work.img}
								alt={`${displayName(work.title)} screenshot`}
								ratio="4 / 3"
								mobileRatio="4 / 3"
							/>
						</figure>
					</article>

					<article class="story-row story-row--right">
						<span class="story-node" aria-hidden="true"><Cell plus size={GRID_SIZE} /></span>
						<figure class="story-art">
							<Cover
								src={`/garden-gallery/${work.title}.png`}
								alt={`${displayName(work.title)} field preview`}
								ratio="3 / 4"
							/>
						</figure>
						<div class="story-card story-intro">
							<Corners size={GRID_SIZE} />
							<Text variant="meta" tone="red">Introduction</Text>
							<Heading level={2} size="section">{displayName(work.title)}</Heading>
							<Text tag="p" variant="body">{project.description}</Text>
						</div>
					</article>

					<article class="story-row story-row--left">
						<span class="story-node" aria-hidden="true"><Cell plus size={GRID_SIZE} /></span>
						<div class="story-posts">
							<div class="story-posts__head">
								<Text variant="meta" tone="muted">Related notes</Text>
								<Link href="/blog" tone="muted" direction="next">All notes</Link>
							</div>
							{#if postsLoading}
								<Text variant="caption" tone="muted">Loading notes…</Text>
							{:else if postsFailed && relatedPosts.length === 0}
								<Text tag="p" variant="body" tone="muted">
									Notes are taking a break. <Link href="/blog" tone="live" direction="next">Read the notes</Link>
								</Text>
							{:else if relatedPosts.length}
								<div class="story-posts__list">
									{#each relatedPosts as post, postIndex (post.id)}
										<PostCard
											href={post.link}
											title={post.title}
											description={post.excerpt}
											dateLabel={post.dateLabel}
											cover={post.image ?? ''}
											index={postIndex}
										/>
									{/each}
								</div>
							{:else}
								<Text tag="p" variant="body" tone="muted">
									<Link href="/blog" tone="live" direction="next">Read the notes</Link>
								</Text>
							{/if}
						</div>
					</article>

					{#if nextWork}
						<article class="story-row story-row--right">
							<span class="story-node" aria-hidden="true"><Cell plus size={GRID_SIZE} /></span>
							<div class="story-next">
								<Text variant="meta" tone="muted">Next project</Text>
								<PostCard
									href={`/works/${nextWork.title}`}
									title={displayName(nextWork.title)}
									description={WORK_CARD_NOTES[nextWork.title] ?? nextWork.category}
									dateLabel="Next project"
									cover={`/garden-gallery/${nextWork.title}.png`}
									index={(index + 1) % works.length}
								/>
							</div>
						</article>
					{/if}
				</section>
			</main>

			<PageBar tag="footer">
				<Link href="/works" tone="muted" direction="back">All work</Link>
				<nav class="work-nav" aria-label="Footer navigation">
					<Link href="/" tone="muted">Home</Link>
					<Link href="/about" tone="muted">About</Link>
					{#each LEGAL_LINKS as link (link.href)}
						<Link href={link.href} tone="muted">{link.label}</Link>
					{/each}
				</nav>
			</PageBar>
		</div>
	</div>
{:else}
	<main class="work-missing" style={`--grid:${GRID_SIZE}px`}>
		<GridBackdrop anchorSelector=".work-missing__inner" />
		<div class="work-missing__inner">
			<PageBar tag="header">
				<Link href="/works" tone="muted" direction="back">All work</Link>
				<Link href="/" tone="muted">Home</Link>
			</PageBar>
			<section class="work-missing__panel">
				<Corners size={GRID_SIZE} />
				<Text variant="meta" tone="red">Work</Text>
				<Heading level={1} size="title">Project not found</Heading>
				<Link href="/works" direction="next">Back to all work</Link>
			</section>
		</div>
	</main>
{/if}

<style>
	:global(html),
	:global(body) {
		margin: 0;
	}

	.work-page,
	.work-missing {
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

	.work-inner,
	.work-missing__inner {
		position: relative;
		z-index: 2;
		width: calc(var(--grid) * 47);
		max-width: 100%;
		margin: 0 auto;
		padding: var(--grid);
		box-sizing: border-box;
	}

	.work-nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 18px;
	}

	main {
		margin-top: calc(var(--grid) * 2);
	}

	.work-hero {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		padding: calc(var(--grid) * 2) 0 calc(var(--grid) * 4);
	}

	.work-hero__media {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		position: relative;
		width: 100%;
	}

	.work-hero__copy {
		position: absolute;
		left: calc(var(--grid) * 2);
		bottom: calc(var(--grid) * 2);
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--grid);
		width: min(calc(100% - var(--grid) * 4), calc(var(--grid) * 25));
		box-sizing: border-box;
		padding: var(--grid);
		background: var(--site-bg, #050508);
	}

	.work-hero__meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 12px;
		min-height: var(--grid);
	}

	.work-hero__links {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 18px;
	}

	.work-timeline {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: calc(var(--grid) * 5);
		padding: calc(var(--grid) * 2);
	}

	.work-timeline__trail {
		position: absolute;
		inset: 0;
		z-index: 0;
		pointer-events: none;
	}

	.timeline-trail-cell {
		position: absolute;
		top: 0;
		left: 0;
		display: block;
		width: var(--grid);
		height: var(--grid);
		line-height: 0;
	}

	.work-timeline > .story-row {
		z-index: 1;
	}

	.story-row {
		position: relative;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: calc(var(--grid) * 3);
		align-items: start;
	}

	.story-node {
		position: absolute;
		top: calc(var(--grid) * 1.5);
		left: 50%;
		z-index: 3;
		display: block;
		line-height: 0;
		transform: translate(-50%, -50%);
	}

	.story-row--left .story-node {
		left: calc(var(--grid) * -1);
	}

	.story-row--right .story-node {
		left: calc(100% + var(--grid));
	}

	.story-card {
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
		box-sizing: border-box;
		min-width: 0;
		padding: var(--grid);
		background: var(--site-surface, #08080c);
	}

	.story-row--left .story-card,
	.story-row--left .story-posts {
		grid-column: 1;
		grid-row: 1;
	}

	.story-row--left .story-art {
		grid-column: 2;
		grid-row: 1;
		justify-self: center;
	}

	.story-row--right .story-card,
	.story-row--right .story-next {
		grid-column: 2;
		grid-row: 1;
	}

	.story-row--right .story-art {
		grid-column: 1;
		grid-row: 1;
		justify-self: center;
	}

	.story-card :global(.ui-heading) {
		margin: 0;
	}

	.story-card :global(.field-text) {
		width: 100%;
	}

	.story-facts {
		display: flex;
		flex-direction: column;
		gap: 0;
		width: 100%;
	}

	.story-fact {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 18px;
		min-height: calc(var(--grid) * 2);
		padding: calc(var(--grid) / 2) 0;
		border-top: 1px dotted color-mix(in srgb, var(--site-text, #f7f5ee) 12%, transparent);
	}

	.story-fact :global(.field-text) {
		width: auto;
	}

	.story-art {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		width: 100%;
		min-width: 0;
		margin: var(--grid) 0 0;
	}

	.story-art--shot :global(.ui-cover__mid img) {
		object-position: top center;
		filter: grayscale(1);
	}

	.story-posts {
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		min-width: 0;
	}

	.story-posts__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 8px 18px;
		min-height: var(--grid);
	}

	.story-posts__list {
		display: flex;
		flex-direction: column;
		gap: var(--grid);
	}

	.story-next {
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		min-width: 0;
	}

	.work-missing__inner {
		padding-top: calc(var(--grid) * 2);
	}

	.work-missing__panel {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--grid);
		margin-top: calc(var(--grid) * 4);
		padding: calc(var(--grid) * 2);
		box-sizing: border-box;
		background: var(--site-surface, #08080c);
	}

	@media (max-width: 1180px) {
		.work-inner,
		.work-missing__inner {
			width: calc(var(--grid) * 35);
		}

		.work-hero {
			grid-template-columns: minmax(0, 1fr) calc(var(--grid) * 17);
		}
	}

	@media (max-width: 920px) {
		.work-inner,
		.work-missing__inner {
			width: calc(var(--grid) * 31);
		}

		.work-hero {
			padding-top: 0;
		}

		.work-timeline {
			gap: calc(var(--grid) * 3);
			padding: calc(var(--grid) * 2) 0;
		}

		.story-row {
			grid-template-columns: minmax(0, 1fr);
			row-gap: var(--grid);
			padding-left: calc(var(--grid) * 2);
		}

		.story-node,
		.story-row--left .story-node,
		.story-row--right .story-node {
			top: calc(var(--grid) * 1.5);
			left: calc(var(--grid) / 2);
		}

		.story-row--left .story-card,
		.story-row--left .story-posts,
		.story-row--right .story-card,
		.story-row--right .story-next,
		.story-row--left .story-art,
		.story-row--right .story-art {
			grid-column: 1;
			grid-row: auto;
			justify-self: stretch;
		}

		.story-art {
			width: 100%;
			margin: 0;
		}
	}

	@media (max-width: 760px) {
		.work-inner,
		.work-missing__inner {
			width: calc(var(--grid) * 14);
		}

		.work-hero__copy {
			position: relative;
			left: auto;
			bottom: auto;
			width: auto;
			margin: calc(var(--grid) * -1) var(--grid) 0;
			backdrop-filter: none;
			-webkit-backdrop-filter: none;
			background: var(--site-surface, #08080c);
		}
	}
</style>

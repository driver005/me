<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { works } from '$lib/data';
	import { WORK_PROJECTS } from '$lib/three/shared/work-content';
	import { workDisplayName as displayName } from '$lib/garden/work-meta';
	import { WORK_PATTERNS } from '$lib/game-of-life/generated-patterns';
	import { patternToGrid, type LifeGrid } from '$lib/game-of-life/life';
	import { fetchBlogPosts, type BlogPost } from '$lib/garden/blog';
	import Button from '$lib/components/Button.svelte';
	import Heading from '$lib/components/Heading.svelte';
	import Link from '$lib/components/Link.svelte';
	import PostCard from '$lib/components/PostCard.svelte';
	import Text from '$lib/components/Text.svelte';

	const BLUE = '#2f5bff';
	const RED = '#ff3b30';
	const DARK_BG = '#050508';
	const LIGHT_BG = '#f7f5ee';

	const slug = $derived(page.params.slug ?? '');
	const index = $derived(works.findIndex((work) => work.title === slug));
	const work = $derived(index >= 0 ? works[index] : null);
	const project = $derived(work ? WORK_PROJECTS[work.title] : null);
	const nextWork = $derived(work ? works[(index + 1) % works.length] : null);
	const relatedPosts = $derived.by(() => {
		if (!work) return [];
		const stop = new Set([
			'and', 'the', 'for', 'with', 'from', 'into', 'that', 'this', 'personal',
			'built', 'small', 'site', 'web', 'project', 'science', 'design', 'development'
		]);
		const tokens = `${displayName(work.title)} ${work.category} ${project?.description ?? ''}`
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


	const STORY_LANES: Array<Array<'left' | 'right' | 'behind-left' | 'behind-right'>> = [
		['left', 'right', 'behind-right', 'left'],
		['left', 'left', 'behind-left', 'right'],
		['left', 'right', 'behind-right', 'right']
	];
	const storyLanes = $derived(STORY_LANES[Math.max(0, index) % STORY_LANES.length]);
	const storyArt = $derived(work ? [work.img, `/garden-gallery/${work.title}.png`] : []);

	let pageEl: HTMLDivElement | undefined = $state();
	let canvasEl: HTMLCanvasElement | undefined = $state();
	let infoEl: HTMLElement | undefined = $state();
	let heroEl: HTMLDivElement | undefined = $state();

	let isLight = $state(false);
	let swapped = $state(false);
	let scrollY = $state(0);
	let infoVisible = $state(false);
	let storyProgress = 0;
	let posts = $state<BlogPost[]>([]);
	let postsLoading = $state(true);
	let postsFailed = $state(false);
	let reducedMotion = $state(false);
	let mounted = $state(false);

	let ctx: CanvasRenderingContext2D | null = null;
	let dpr = 1;
	let viewW = 0;
	let viewH = 0;
	let cellW = 32;
	let cellH = 32;
	let gridCols = 0;
	let gridRows = 0;
	let frameRaf = 0;
	let resizeTimer: ReturnType<typeof setTimeout> | null = null;
	let manualTheme = false;
	let frameGrid: LifeGrid | null = null;

	function palette() {
		const dark = !isLight;
		const live = dark !== swapped ? RED : BLUE;
		const grid = dark !== swapped ? BLUE : RED;
		return { live, grid, ink: isLight ? LIGHT_BG : DARK_BG };
	}

	function drawPlusCell(
		x: number,
		y: number,
		w: number,
		h: number,
		live: string,
		ink: string
	): void {
		const unit = Math.min(w, h);
		const arm = unit * 0.22;
		const thickness = Math.max(1.6, unit * 0.075);
		ctx!.fillStyle = live;
		ctx!.fillRect(x, y, w + 0.5, h + 0.5);
		ctx!.fillStyle = ink;
		const cx = x + w / 2;
		const cy = y + h / 2;
		ctx!.fillRect(cx - thickness / 2, cy - arm, thickness, arm * 2);
		ctx!.fillRect(cx - arm, cy - thickness / 2, arm * 2, thickness);
	}

	function drawBackground(scroll: number): void {
		if (!ctx || !canvasEl) return;
		const { live, ink } = palette();
		const motionScroll = reducedMotion ? 0 : scroll;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, viewW, viewH);

		const unit = Math.min(cellW, cellH);
		const minusW = Math.max(6, unit * 0.34);
		const minusH = Math.max(1.8, unit * 0.075);

		// Outside the bordered image: a full field of minus marks in the active color.
		const shiftY = motionScroll * 0.28;
		const phaseY = ((shiftY % cellH) + cellH) % cellH;
		ctx.fillStyle = live;
		ctx.globalAlpha = 0.7;
		for (let j = -1; j <= gridRows; j += 1) {
			const cy = j * cellH - phaseY + cellH / 2;
			for (let i = -1; i <= gridCols; i += 1) {
				const cx = i * cellW + cellW / 2;
				ctx.fillRect(cx - minusW / 2, cy - minusH / 2, minusW, minusH);
			}
		}
		ctx.globalAlpha = 1;

		// Viewport-sized project image field, framed by a plus-field border.
		const frameTop = -scroll;
		if (frameGrid && frameTop < viewH && frameTop + viewH > 0) {
			ctx.save();
			ctx.beginPath();
			ctx.rect(0, frameTop, viewW, viewH);
			ctx.clip();
			ctx.clearRect(0, frameTop, viewW, viewH);

			// Image conversion uses the active color only: black/red or white/blue.
			ctx.fillStyle = live;
			ctx.globalAlpha = 0.76;
			for (let r = 0; r < frameGrid.rows; r += 1) {
				const py = (r + 1) * cellH - scroll;
				if (py > viewH || py + cellH < 0) continue;
				const row = r * frameGrid.cols;
				const cy = py + cellH / 2;
				for (let c = 0; c < frameGrid.cols; c += 1) {
					if (frameGrid.cells[row + c]) continue;
					const cx = (c + 1) * cellW + cellW / 2;
					ctx.fillRect(cx - minusW / 2, cy - minusH / 2, minusW, minusH);
				}
			}

			ctx.fillStyle = live;
			ctx.globalAlpha = 1;
			for (let r = 0; r < frameGrid.rows; r += 1) {
				const py = (r + 1) * cellH - scroll;
				if (py > viewH || py + cellH < 0) continue;
				const row = r * frameGrid.cols;
				for (let c = 0; c < frameGrid.cols; c += 1) {
					if (!frameGrid.cells[row + c]) continue;
					ctx.fillRect((c + 1) * cellW, py, cellW + 0.5, cellH + 0.5);
				}
			}

			const arm = unit * 0.22;
			const thickness = Math.max(1.6, unit * 0.075);
			ctx.fillStyle = ink;
			for (let r = 0; r < frameGrid.rows; r += 1) {
				const py = (r + 1) * cellH - scroll;
				if (py > viewH || py + cellH < 0) continue;
				const row = r * frameGrid.cols;
				const cy = py + cellH / 2;
				for (let c = 0; c < frameGrid.cols; c += 1) {
					if (!frameGrid.cells[row + c]) continue;
					const cx = (c + 1) * cellW + cellW / 2;
					ctx.fillRect(cx - thickness / 2, cy - arm, thickness, arm * 2);
					ctx.fillRect(cx - arm, cy - thickness / 2, arm * 2, thickness);
				}
			}

			// Border rectangle made of active plus fields, same grid as the line.
			for (let c = 0; c < gridCols; c += 1) {
				drawPlusCell(c * cellW, -scroll, cellW, cellH, live, ink);
				drawPlusCell(c * cellW, (gridRows - 1) * cellH - scroll, cellW, cellH, live, ink);
			}
			for (let r = 1; r < gridRows - 1; r += 1) {
				drawPlusCell(0, r * cellH - scroll, cellW, cellH, live, ink);
				drawPlusCell((gridCols - 1) * cellW, r * cellH - scroll, cellW, cellH, live, ink);
			}
			ctx.restore();
		}

		// Storyline: active plus fields travel from left to right lanes with a horizontal
		// grid step between sections, and pass behind wide behind-lane cards.
		const wrap = infoEl?.querySelector<HTMLElement>('.story-wrap');
		const nodeEls = infoEl?.querySelectorAll<HTMLElement>('.story-node');
		if (wrap && nodeEls?.length) {
			const wrapRect = wrap.getBoundingClientRect();
			const scrollNow = scroll;
			const startDocY = viewH;
			const endDocY = wrapRect.bottom + scrollNow - 10;
			const span = Math.max(0, endDocY - startDocY);
			const headDocY = startDocY + span * storyProgress;
			const startRow = Math.floor(startDocY / cellH);
			const endRow = Math.floor(headDocY / cellH);

			const items = Array.from(nodeEls).map((node) => {
				const rect = node.getBoundingClientRect();
				const entry = node.closest<HTMLElement>('.story-entry') ?? node.parentElement;
				const entryRect = entry?.getBoundingClientRect();
				return {
					col: Math.round((rect.left + rect.width / 2 - cellW / 2) / cellW),
					topDoc: (entryRect?.top ?? rect.top) + scrollNow,
					bottomDoc: (entryRect?.bottom ?? rect.bottom) + scrollNow
				};
			});

			// Lane turns happen at the exact vertical center of the gap between sections.
			const anchors: Array<{ row: number; col: number }> = [];
			for (let i = 1; i < items.length; i += 1) {
				const previous = items[i - 1];
				const current = items[i];
				if (!previous || !current) continue;
				const gapMidDoc = (previous.bottomDoc + current.topDoc) / 2;
				anchors.push({ row: Math.floor(gapMidDoc / cellH), col: current.col });
			}
			anchors.sort((a, b) => a.row - b.row);

			if (endRow >= startRow) {
				let currentCol = items[0]?.col ?? 0;
				let anchorIndex = 0;
				for (let r = startRow; r <= endRow; r += 1) {
					while (anchorIndex < anchors.length && anchors[anchorIndex].row <= r) {
						const targetCol = anchors[anchorIndex].col;
						if (targetCol !== currentCol) {
							const lo = Math.min(currentCol, targetCol);
							const hi = Math.max(currentCol, targetCol);
							for (let c = lo; c <= hi; c += 1) {
								drawPlusCell(c * cellW, r * cellH - scrollNow, cellW, cellH, live, ink);
							}
							currentCol = targetCol;
						}
						anchorIndex += 1;
					}
					drawPlusCell(currentCol * cellW, r * cellH - scrollNow, cellW, cellH, live, ink);
				}
			}
		}
	}

	function snapToColumn(x: number): number {
		const col = Math.round((x - cellW / 2) / cellW);
		return col * cellW + cellW / 2;
	}

	function syncStoryLayout(): void {
		if (!infoEl) return;
		const wrap = infoEl.querySelector<HTMLElement>('.story-wrap');
		if (!wrap) return;
		const wrapRect = wrap.getBoundingClientRect();
		if (!wrapRect.width) return;
		const mobile = window.innerWidth <= 760;
		const inset = mobile ? 15 : 75;
		const gap = mobile ? 36 : 68;
		const leftCenter = snapToColumn(wrapRect.left + inset);
		const rightCenter = snapToColumn(wrapRect.right - inset);
		const leftOffset = leftCenter - wrapRect.left;
		const rightOffset = wrapRect.right - rightCenter;
		wrap.style.setProperty('--story-line-offset-left', `${leftOffset}px`);
		wrap.style.setProperty('--story-line-offset-right', `${rightOffset}px`);
		wrap.style.setProperty('--story-line-pad-left', `${leftOffset + gap}px`);
		wrap.style.setProperty('--story-line-pad-right', `${rightOffset + gap}px`);
	}

	function updateParallax(): void {
		if (!infoEl) return;
		const arts = infoEl.querySelectorAll<HTMLElement>('.story-art');
		if (reducedMotion) {
			arts.forEach((art) => art.style.removeProperty('transform'));
			return;
		}
		const baseDepth = window.innerWidth <= 760 ? 0 : 42;
		arts.forEach((art, i) => {
			const parent = art.parentElement;
			if (!parent) return;
			const rect = parent.getBoundingClientRect();
			const center = rect.top + rect.height / 2;
			const ratio = Math.max(-1.5, Math.min(1.5, (center - viewH / 2) / Math.max(1, viewH)));
			const depth = baseDepth * (i === 0 ? 1 : 1.4);
			art.style.transform = `translate3d(0, ${(-ratio * depth).toFixed(1)}px, 0)`;
		});
	}

	function setupCanvas(): void {
		if (!canvasEl) return;
		viewW = window.innerWidth;
		viewH = window.innerHeight;
		const base = viewW < 640 ? 24 : 32;
		gridCols = Math.max(8, Math.round(viewW / base));
		gridRows = Math.max(8, Math.round(viewH / base));
		cellW = viewW / gridCols;
		cellH = viewH / gridRows;
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvasEl.width = Math.round(viewW * dpr);
		canvasEl.height = Math.round(viewH * dpr);
		ctx = canvasEl.getContext('2d');
		if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		const pattern = work ? WORK_PATTERNS[work.title] : null;
		frameGrid = pattern
			? patternToGrid(pattern, Math.max(1, gridCols - 2), Math.max(1, gridRows - 2))
			: null;
		syncStoryLayout();
		drawBackground(scrollY);
		updateParallax();
	}

	function applyTheme(light: boolean, persist = true): void {
		isLight = light;
		manualTheme = persist;
		drawBackground(window.scrollY);
		if (persist) localStorage.setItem('life-theme', light ? 'light' : 'dark');
	}

	function toggleTheme(): void {
		applyTheme(!isLight);
	}

	function swapColors(): void {
		swapped = !swapped;
		drawBackground(window.scrollY);
	}

	function updateStoryProgress(scroll: number = window.scrollY): void {
		if (!infoEl) return;
		const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
		const raw = scroll / maxScroll;
		storyProgress = reducedMotion ? 1 : Math.max(0, Math.min(1, raw));

		const wrap = infoEl.querySelector<HTMLElement>('.story-wrap');
		const wrapRect = wrap?.getBoundingClientRect();
		let headScreenY = Number.POSITIVE_INFINITY;
		if (wrapRect) {
			const startDocY = viewH;
			const endDocY = wrapRect.bottom + scroll - 10;
			const headDocY = startDocY + Math.max(0, endDocY - startDocY) * storyProgress;
			headScreenY = headDocY - scroll;
		}
		infoEl.querySelectorAll<HTMLElement>('.story-entry').forEach((entry) => {
			const node = entry.querySelector<HTMLElement>('.story-node');
			if (!node) return;
			const nodeRect = node.getBoundingClientRect();
			entry.classList.toggle('is-lit', nodeRect.top + 16 <= headScreenY);
		});
	}

	function updateHeroTransform(scroll: number): void {
		if (!heroEl) return;
		heroEl.style.transform = reducedMotion
			? 'none'
			: `translate3d(0, ${(-scroll * 0.28).toFixed(2)}px, 0)`;
	}

	function renderFrame(): void {
		frameRaf = requestAnimationFrame(renderFrame);
		const currentScroll = window.scrollY;
		if (scrollY !== currentScroll) scrollY = currentScroll;
		if (infoEl) updateStoryProgress(currentScroll);
		updateHeroTransform(currentScroll);
		drawBackground(currentScroll);
		updateParallax();
	}
	function onResize(): void {
		if (resizeTimer) clearTimeout(resizeTimer);
		resizeTimer = setTimeout(() => {
			setupCanvas();
			updateStoryProgress(window.scrollY);
			drawBackground(window.scrollY);
		}, 120);
	}

	function onKeydown(event: KeyboardEvent): void {
		const target = event.target as HTMLElement | null;
		if (target?.closest('input, textarea, select, button, a')) return;
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		const key = event.key.toLowerCase();
		if (key === 'c') swapColors();
		else if (key === 't') toggleTheme();
	}

	async function loadPosts(): Promise<void> {
		try {
			const latest = await fetchBlogPosts();
			posts = latest;
			postsFailed = false;
		} catch {
			postsFailed = true;
		} finally {
			postsLoading = false;
		}
	}

	function domainFor(url: string): string {
		try {
			return new URL(url).hostname.replace(/^www\./, '');
		} catch {
			return url;
		}
	}

	$effect(() => {
		if (!mounted) return;
		slug;
		requestAnimationFrame(() => {
			window.scrollTo(0, 0);
			scrollY = 0;
			infoVisible = false;
			storyProgress = 0;
			setupCanvas();
			updateStoryProgress(0);
			updateHeroTransform(0);
			drawBackground(0);
			updateParallax();
		});
	});

	onMount(() => {
		mounted = true;
		const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
		reducedMotion = motion.matches;

		const storedTheme = localStorage.getItem('life-theme');
		const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
		if (storedTheme === 'light' || storedTheme === 'dark') {
			manualTheme = true;
			isLight = storedTheme === 'light';
		} else {
			isLight = !systemDark.matches;
		}

		const onSystemTheme = (event: MediaQueryListEvent) => {
			if (!manualTheme) applyTheme(!event.matches, false);
		};
		systemDark.addEventListener('change', onSystemTheme);

		setupCanvas();
		updateStoryProgress(window.scrollY);
		updateHeroTransform(window.scrollY);
		drawBackground(window.scrollY);
		updateParallax();
		void loadPosts();
		frameRaf = requestAnimationFrame(renderFrame);
		window.addEventListener('resize', onResize);
		window.addEventListener('keydown', onKeydown);

		let observer: IntersectionObserver | null = null;
		if (infoEl) {
			observer = new IntersectionObserver(
				(entries) => {
					for (const entry of entries) {
						if (entry.isIntersecting) {
							infoVisible = true;
						}
					}
				},
				{ threshold: 0.08, rootMargin: '0px 0px -8% 0px' }
			);
			observer.observe(infoEl);
		}

		return () => {
			if (frameRaf) cancelAnimationFrame(frameRaf);
			if (resizeTimer) clearTimeout(resizeTimer);
			observer?.disconnect();
			systemDark.removeEventListener('change', onSystemTheme);
			window.removeEventListener('resize', onResize);
			window.removeEventListener('keydown', onKeydown);
		};
	});
</script>

<svelte:head>
	<title>{work ? `${displayName(work.title)} — Work — Adrián Fernández` : 'Work not found'}</title>
	<meta name="robots" content="noindex" />
	<meta name="description" content={project?.description ?? 'Selected work by Adrián Fernández.'} />
</svelte:head>

{#if work && project && nextWork}
	<div
		class="work-page"
		class:is-light={isLight}
		class:is-swapped={swapped}
		bind:this={pageEl}
	>
		<canvas class="work-bg" bind:this={canvasEl} aria-hidden="true"></canvas>

		<header class="work-top" class:is-scrolled={scrollY > 40}>
			<Link href="/works" tone="muted" direction="back">All work</Link>
			<Text variant="meta" tone="muted">
				(Work / {String(index + 1).padStart(2, '0')} / {String(works.length).padStart(2, '0')}) — {displayName(work.title)}
			</Text>
			<div class="work-top-right">
				<Button size="sm" variant="ghost" label={isLight ? 'White' : 'Dark'} onclick={toggleTheme} />
				<Button size="sm" variant="ghost" label="Swap colors" onclick={swapColors} />
			</div>
		</header>

		<main>
			<section class="work-hero" aria-labelledby="work-title">
				<div class="hero-stack" bind:this={heroEl}>
					<div class="hero-copy">
						<span class="hero-eyebrow">({work.year} · {work.category})</span>
						<h1 id="work-title">{displayName(work.title)}</h1>
					</div>
				</div>

				<div class="scroll-cue" aria-hidden="true">
					<span>Scroll</span>
					<span>↓</span>
				</div>
			</section>

			<section class="work-info" id="info" bind:this={infoEl} aria-label="Project story">
				<div class="story-wrap" class:is-visible={infoVisible}>
					<article class={`story-entry lane-${storyLanes[0]}`}>
						<span class="story-node" aria-hidden="true"></span>
						{#if storyArt[0]}
							<figure class={`story-art ${storyLanes[0] === 'right' ? 'art-left' : 'art-right'}`} aria-hidden="true">
								<img src={storyArt[0]} alt="" loading="lazy" draggable="false" />
							</figure>
						{/if}
						<aside class="story-card story-meta">
							<span class="info-label">(Project)</span>
							<dl>
								<div>
									<dt>(Client)</dt>
									<dd>{work.client}</dd>
								</div>
								<div>
									<dt>(Type)</dt>
									<dd>{work.category}</dd>
								</div>
								<div>
									<dt>(Year)</dt>
									<dd>{work.year}</dd>
								</div>
								<div>
									<dt>(Index)</dt>
									<dd>{String(index + 1).padStart(2, '0')} / {String(works.length).padStart(2, '0')}</dd>
								</div>
							</dl>
							<Link href={work.href} external direction="next">Visit {domainFor(work.href)}</Link>
						</aside>
					</article>

					<article class={`story-entry lane-${storyLanes[1]}`}>
						<span class="story-node" aria-hidden="true"></span>
						{#if storyArt[1]}
							<figure class={`story-art ${storyLanes[1] === 'right' ? 'art-left' : 'art-right'}`} aria-hidden="true">
								<img src={storyArt[1]} alt="" loading="lazy" draggable="false" />
							</figure>
						{/if}
						<div class="story-card story-intro">
							<span class="info-label">(Introduction)</span>
							<p class="info-lead">{project.description}</p>
						</div>
					</article>

					<article class={`story-entry lane-${storyLanes[2]}`}>
						<span class="story-node" aria-hidden="true"></span>
						<div class="story-card story-posts">
							<span class="info-label">(Related posts)</span>
							{#if postsLoading}
								<div class="posts-skeleton" aria-label="Loading related posts">
									<span></span><span></span>
								</div>
							{:else if postsFailed && relatedPosts.length === 0}
								<Text tag="p" variant="body" tone="muted">
									Notes are taking a break. <Link href="/blog" tone="live" direction="next">Read the notes</Link>
								</Text>
							{:else if relatedPosts.length}
								<div class="related-grid">
									{#each relatedPosts as post, i (post.id)}
										<PostCard
											href={post.link}
											title={post.title}
											description={post.excerpt}
											dateLabel={post.dateLabel}
											cover={post.image ?? ''}
											index={i}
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

					<article class={`story-entry story-entry-next lane-${storyLanes[3]}`}>
						<span class="story-node" aria-hidden="true"></span>
						<div class="story-card info-next">
							<PostCard
								href={`/works/${nextWork.title}`}
								title={displayName(nextWork.title)}
								description={nextWork.category}
								dateLabel="Next project"
								cover={nextWork.img}
							/>
						</div>
					</article>
				</div>
			</section>
		</main>
	</div>
{:else}
	<main class="work-missing">
		<canvas class="work-bg" aria-hidden="true"></canvas>
		<div class="work-missing-copy">
			<Link href="/works" tone="muted" direction="back">All work</Link>
			<Heading level={1} size="title">Project not found</Heading>
		</div>
	</main>
{/if}

<style>
	:global(html),
	:global(body) {
		margin: 0;
	}

	.work-page {
		--blue: #2f5bff;
		--red: #ff3b30;
		--ink: #050508;
		--text: #f7f5ee;
		--live: var(--red);
		--grid: var(--red);
		position: relative;
		min-height: 100svh;
		overflow: clip;
		background: var(--ink);
		color: var(--live);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		-webkit-font-smoothing: antialiased;
	}

	.work-page.is-light {
		--ink: #f7f5ee;
		--text: #050508;
		--live: var(--blue);
		--grid: var(--blue);
	}

	.work-page.is-swapped {
		--live: var(--blue);
		--grid: var(--blue);
	}

	.work-page.is-light.is-swapped {
		--live: var(--red);
		--grid: var(--red);
	}

	.work-bg {
		position: fixed;
		inset: 0;
		z-index: 0;
		display: block;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}

	.work-top {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 20;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: max(16px, env(safe-area-inset-top)) 22px 20px;
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.1em;
		line-height: 1.2;
		text-transform: uppercase;
		pointer-events: none;
	}

	.work-top.is-scrolled {
		background: color-mix(in srgb, var(--ink) 88%, transparent);
		border-bottom: 1px solid color-mix(in srgb, var(--grid) 34%, transparent);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
	}

	.work-top > * {
		pointer-events: auto;
	}

	.work-top-right {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 6px;
	}

	.work-tag {
		padding: 5px 10px;
		background: color-mix(in srgb, var(--ink) 78%, transparent);
		color: var(--text);
		text-align: center;
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
	}

	.work-chip {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 34px;
		padding: 7px 11px;
		border: 1px solid color-mix(in srgb, var(--grid) 65%, transparent);
		border-radius: 0;
		background: color-mix(in srgb, var(--ink) 72%, transparent);
		color: var(--live);
		font: inherit;
		letter-spacing: inherit;
		text-transform: inherit;
		text-decoration: none;
		cursor: pointer;
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
		transition:
			background-color 160ms ease,
			color 160ms ease,
			border-color 160ms ease;
	}

	.work-chip:hover,
	.work-chip:focus-visible {
		background: var(--live);
		border-color: var(--live);
		color: var(--ink);
		outline: none;
	}

	.work-pair {
		display: inline-flex;
		gap: 3px;
	}

	.work-pair i {
		display: block;
		width: 7px;
		height: 7px;
		border: 1px solid currentColor;
	}

	.work-pair i:first-child {
		background: var(--live);
	}

	.work-pair i:last-child {
		background: var(--grid);
	}

	main {
		position: relative;
		z-index: 2;
	}

	.work-hero {
		position: relative;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		min-height: 100svh;
		padding: 112px 24px 92px;
		box-sizing: border-box;
	}

	.hero-stack {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
		width: min(100%, 1320px);
		will-change: transform;
	}

	.hero-copy {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		width: 100%;
		text-align: left;
	}

	.hero-eyebrow {
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--grid);
	}

	.hero-copy h1 {
		margin: 0;
		font-family: 'Cabinet Grotesk', 'Libre Franklin', sans-serif;
		font-size: clamp(4rem, 15vw, 14rem);
		font-weight: 900;
		line-height: 0.78;
		letter-spacing: -0.065em;
		color: var(--text);
		text-wrap: balance;
		text-shadow:
			0 14px 44px color-mix(in srgb, var(--ink) 50%, transparent),
			0 0 2px color-mix(in srgb, var(--ink) 90%, transparent);
	}

	.scroll-cue {
		position: absolute;
		left: 50%;
		bottom: 48px;
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 6px 10px;
		background: color-mix(in srgb, var(--ink) 76%, transparent);
		transform: translateX(-50%);
		font-size: 9px;
		font-weight: 600;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--grid);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
		animation: cue-bob 2.6s ease-in-out infinite;
	}

	@keyframes cue-bob {
		0%,
		100% {
			translate: 0 0;
		}
		50% {
			translate: 0 4px;
		}
	}

	.work-info {
		position: relative;
		padding: 340px 24px 130px;
	}

	.story-wrap {
		--story-line-offset-left: 74px;
		--story-line-offset-right: 74px;
		--story-line-pad-left: 148px;
		--story-line-pad-right: 148px;
		position: relative;
		max-width: 1120px;
		margin: 0 auto;
		opacity: 0;
		transform: translateY(42px);
		transition:
			opacity 0.7s cubic-bezier(0.22, 1, 0.36, 1),
			transform 0.9s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.story-wrap.is-visible {
		opacity: 1;
		transform: none;
	}

	.story-entry {
		position: relative;
		z-index: 1;
		padding-left: var(--story-line-pad-left, 148px);
		margin-bottom: 1120px;
	}

	.story-entry.lane-right {
		padding-left: 0;
		padding-right: var(--story-line-pad-right, 148px);
	}

	.story-entry.lane-right .story-card,
	.story-entry.lane-right .info-next {
		margin-left: auto;
	}

	.story-entry.lane-behind-left,
	.story-entry.lane-behind-right {
		padding-left: 0;
		padding-right: 0;
	}

	.story-entry.lane-behind-left .story-card,
	.story-entry.lane-behind-right .story-card,
	.story-entry.lane-behind-left .info-next,
	.story-entry.lane-behind-right .info-next {
		max-width: none;
		width: 100%;
		margin-left: 0;
	}

	.story-entry:last-child {
		margin-bottom: 0;
	}

	.story-node {
		position: absolute;
		left: var(--story-line-offset-left, 74px);
		transform: translateX(-50%);
		top: 22px;
		width: 1px;
		height: 1px;
		pointer-events: none;
		opacity: 0;
	}

	.story-entry.lane-right .story-node,
	.story-entry.lane-behind-right .story-node {
		left: auto;
		right: var(--story-line-offset-right, 74px);
		transform: translateX(50%);
	}

	.story-art {
		position: absolute;
		top: 26px;
		z-index: 0;
		width: clamp(110px, 13vw, 190px);
		aspect-ratio: 4 / 5;
		margin: 0;
		border: 1px solid var(--live);
		background: var(--ink);
		overflow: hidden;
		pointer-events: none;
		will-change: transform;
		box-shadow: 10px 10px 0 color-mix(in srgb, var(--grid) 26%, transparent);
	}

	.story-art.art-right {
		right: 0;
	}

	.story-art.art-left {
		left: 0;
	}

	.story-art img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center 20%;
	}

	.story-card {
		position: relative;
		box-sizing: border-box;
		padding: 24px;
		border: 1px solid color-mix(in srgb, var(--grid) 58%, transparent);
		background: color-mix(in srgb, var(--ink) 88%, transparent);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
	}

	.story-meta {
		max-width: min(560px, calc(100% - 220px));
	}

	.story-intro {
		max-width: min(840px, calc(100% - 220px));
	}

	.info-label {
		display: block;
		margin-bottom: 16px;
		font-size: 9px;
		font-weight: 600;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--grid);
	}

	.story-meta dl {
		display: grid;
		gap: 12px;
		margin: 0 0 24px;
	}

	.story-meta dl > div {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding-bottom: 10px;
		border-bottom: 1px solid color-mix(in srgb, var(--grid) 24%, transparent);
		font-size: 12px;
	}

	.story-meta dt {
		color: var(--grid);
		white-space: nowrap;
	}

	.story-meta dd {
		margin: 0;
		text-align: right;
		color: var(--text);
	}

	.info-cta {
		display: inline-flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		width: 100%;
		min-height: 42px;
		padding: 0 14px;
		box-sizing: border-box;
		border: 1px solid var(--live);
		background: var(--live);
		color: var(--ink);
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		text-decoration: none;
		transition:
			background-color 160ms ease,
			color 160ms ease;
	}

	.info-cta:hover,
	.info-cta:focus-visible {
		background: transparent;
		color: var(--live);
		outline: none;
	}

	.info-lead {
		margin: 0;
		font-family: 'Cabinet Grotesk', 'Libre Franklin', sans-serif;
		font-size: clamp(1.8rem, 4vw, 3.3rem);
		font-weight: 800;
		line-height: 1.02;
		letter-spacing: -0.04em;
		color: var(--text);
		text-wrap: balance;
	}

	.story-posts {
		max-width: 840px;
	}

	.related-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 18px;
	}

	.post-list {
		display: grid;
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.post-row {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 10px;
		border: 1px solid color-mix(in srgb, var(--grid) 42%, transparent);
		color: var(--text);
		text-decoration: none;
		transition:
			background-color 180ms ease,
			border-color 180ms ease,
			color 180ms ease;
	}

	.post-row:hover,
	.post-row:focus-visible {
		background: color-mix(in srgb, var(--live) 12%, transparent);
		border-color: var(--live);
		color: var(--live);
		outline: none;
	}

	.post-row img {
		display: block;
		width: 86px;
		height: 62px;
		object-fit: cover;
		border: 1px solid color-mix(in srgb, var(--grid) 40%, transparent);
		flex: none;
	}

	.post-copy {
		display: flex;
		flex-direction: column;
		gap: 3px;
		min-width: 0;
		flex: 1;
	}

	.post-copy small {
		font-size: 9px;
		font-weight: 600;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--grid);
	}

	.post-copy strong {
		font-family: 'Cabinet Grotesk', 'Libre Franklin', sans-serif;
		font-size: 21px;
		font-weight: 900;
		line-height: 0.98;
		letter-spacing: -0.035em;
	}

	.post-copy em {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		font-style: normal;
		font-size: 10px;
		line-height: 1.35;
		color: color-mix(in srgb, var(--text) 68%, transparent);
	}

	.post-arrow {
		flex: none;
		padding-right: 2px;
		font-family: 'Cabinet Grotesk', sans-serif;
		font-size: 22px;
		line-height: 1;
	}

	.posts-status {
		margin: 0;
		font-size: 11px;
		line-height: 1.5;
		color: var(--text);
	}

	.posts-status a {
		color: var(--live);
		text-underline-offset: 3px;
	}

	.posts-skeleton {
		display: grid;
		gap: 10px;
	}

	.posts-skeleton span {
		display: block;
		height: 82px;
		border: 1px solid color-mix(in srgb, var(--grid) 24%, transparent);
		background: linear-gradient(
			90deg,
			color-mix(in srgb, var(--grid) 8%, transparent) 20%,
			color-mix(in srgb, var(--grid) 22%, transparent) 40%,
			color-mix(in srgb, var(--grid) 8%, transparent) 60%
		);
		background-size: 220% 100%;
		animation: post-shimmer 1.3s linear infinite;
	}

	@keyframes post-shimmer {
		0% {
			background-position: 120% 0;
		}
		100% {
			background-position: -120% 0;
		}
	}

	.info-next {
		display: flex;
		align-items: center;
		gap: 16px;
		width: 100%;
		max-width: 700px;
		padding: 12px;
		border: 1px solid color-mix(in srgb, var(--grid) 58%, transparent);
		color: var(--text);
		text-decoration: none;
		transition:
			background-color 180ms ease,
			border-color 180ms ease,
			color 180ms ease;
	}

	.info-next:hover,
	.info-next:focus-visible {
		background: color-mix(in srgb, var(--live) 14%, transparent);
		border-color: var(--live);
		color: var(--live);
		outline: none;
	}

	.info-next img {
		display: block;
		width: 92px;
		height: 64px;
		object-fit: cover;
		object-position: center 20%;
		border: 1px solid color-mix(in srgb, var(--grid) 45%, transparent);
		flex: none;
	}

	.info-next-copy {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}

	.info-next-copy small {
		font-size: 9px;
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--grid);
	}

	.info-next-copy strong {
		font-family: 'Cabinet Grotesk', sans-serif;
		font-size: 28px;
		font-weight: 900;
		line-height: 0.9;
		letter-spacing: -0.04em;
	}

	.info-next-copy em {
		font-size: 10px;
		font-style: normal;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--grid);
	}

	.info-next-arrow {
		margin-left: auto;
		padding-right: 4px;
		font-family: 'Cabinet Grotesk', sans-serif;
		font-size: 28px;
		line-height: 1;
	}

	.work-missing {
		position: fixed;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		background: #050508;
		color: #ff3b30;
		font-family: 'JetBrains Mono', monospace;
	}

	.work-missing .work-bg {
		position: absolute;
	}

	.work-missing-copy {
		position: relative;
		z-index: 2;
		display: flex;
		flex-direction: column;
		gap: 16px;
		align-items: center;
	}

	.work-missing-copy a {
		color: #2f5bff;
		font-size: 12px;
	}

	.work-missing-copy h1 {
		margin: 0;
		font-family: 'Cabinet Grotesk', sans-serif;
		font-size: clamp(3rem, 10vw, 7rem);
		line-height: 0.85;
		text-align: center;
	}

	@media (max-width: 760px) {
		.work-top {
			padding: max(12px, env(safe-area-inset-top)) 12px 16px;
			font-size: 9px;
		}

		.work-tag {
			display: none;
		}

		.work-top-right {
			gap: 5px;
		}

		.work-chip {
			padding: 7px 9px;
			gap: 6px;
		}

		.work-hero {
			min-height: 100svh;
			padding: 84px 14px 78px;
		}

		.scroll-cue {
			bottom: 38px;
		}

		.hero-stack {
			gap: 8px;
		}

		.hero-copy h1 {
			font-size: clamp(3.4rem, 18vw, 6.4rem);
		}

		.work-info {
			padding: 200px 14px 80px;
		}

		.story-wrap {
			--story-line-offset-left: 15px;
		}

		.story-entry,
		.story-entry.lane-right,
		.story-entry.lane-behind-left,
		.story-entry.lane-behind-right {
			padding-left: var(--story-line-pad-left, 38px);
			padding-right: 0;
			margin-bottom: 544px;
		}

		.story-entry.lane-right .story-card,
		.story-entry.lane-right .info-next {
			margin-left: 0;
		}

		.story-entry .story-node,
		.story-entry.lane-right .story-node,
		.story-entry.lane-behind-right .story-node {
			left: var(--story-line-offset-left, 15px);
			right: auto;
			transform: translateX(-50%);
		}

		.story-meta,
		.story-intro {
			max-width: none;
		}

		.story-art {
			display: none;
		}

		.story-card {
			padding: 18px;
		}

		.info-lead {
			font-size: clamp(1.7rem, 8vw, 2.4rem);
		}

		.post-row {
			padding: 9px;
			gap: 10px;
		}

		.post-row img {
			width: 66px;
			height: 52px;
		}

		.post-copy strong {
			font-size: 17px;
		}

		.info-next {
			padding: 10px;
		}

		.info-next img {
			width: 72px;
			height: 54px;
		}

		.info-next-copy strong {
			font-size: 23px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scroll-cue {
			animation: none;
		}

		.story-wrap {
			opacity: 1;
			transform: none;
			transition: none;
		}


		.hero-stack {
			transform: none !important;
		}

		.work-chip,
		.info-cta,
		.info-next,
		.post-row {
			transition: none;
		}

		.posts-skeleton span {
			animation: none;
		}
	}
</style>

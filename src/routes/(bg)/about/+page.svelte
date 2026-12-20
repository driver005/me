<script lang="ts">
	import Chip from '$lib/components/Chip.svelte';
	import Corners from '$lib/components/Corners.svelte';
	import Cover from '$lib/components/Cover.svelte';
	import Glyph from '$lib/components/Glyph.svelte';
	import Heading from '$lib/components/Heading.svelte';
	import Link from '$lib/components/Link.svelte';
	import PageBar from '$lib/components/PageBar.svelte';
	import Text from '$lib/components/Text.svelte';
	import { LEGAL_LINKS } from '$lib/pages/legal/data';
	import { INFO_CONTENT } from '$lib/pages/about/info-content';
	import { m } from '$lib/paraglide/messages';
	import { GRID_SIZE } from '$lib/design/grid';
</script>

<svelte:head>
	<title>{m['about.meta']()} {m['common.title_suffix']()}</title>
</svelte:head>

<main class="about-page grid-page" style={`--grid:${GRID_SIZE}px`}>
	<PageBar tag="header">
		<Link href="/" tone="muted" direction="back">Home</Link>
		<nav class="about-nav" aria-label="Info navigation">
			<Link href="/works" tone="muted">Work</Link>
			<Link href="/blog" tone="muted">Notes</Link>
			<Link href="/write" tone="muted">Write</Link>
		</nav>
	</PageBar>

	<section class="about-hero" aria-labelledby="about-title">
		<div class="about-mobile-title">
			<Corners size={GRID_SIZE} />
			<Heading level={1} size="display">About.</Heading>
		</div>
		<div class="about-wordmark">
			<Glyph text="ABOUT" cell={GRID_SIZE} label="About" />
		</div>
		<h1 id="about-title" class="sr-only">{m['about.meta']()}</h1>
	</section>

	<div class="about-layout">
		<figure class="about-portrait">
			<Cover src="/garden-gallery/portrait.png" alt="Adrián Fernández" ratio="3 / 4" bleed />
		</figure>

		<div class="about-content">
			<section class="about-panel about-panel--bio" aria-labelledby="about-bio">
				<Corners size={GRID_SIZE} />
				<header class="about-panel__head">
					<Text variant="meta" tone="red">Profile</Text>
					<Heading id="about-bio" level={2} size="section">Adrián Fernández</Heading>
				</header>
				<div class="about-copy">
					{#each INFO_CONTENT.paragraphs as paragraph (paragraph)}
						<Text tag="p" variant="body">{paragraph}</Text>
					{/each}
				</div>
			</section>

			<div class="about-details">
				{#if INFO_CONTENT.tools.length}
					<section class="about-panel" aria-labelledby="about-tools">
						<Corners size={GRID_SIZE} />
						<Text id="about-tools" variant="meta" tone="muted">Tools</Text>
						<div class="about-tags">
							{#each INFO_CONTENT.tools as tool (tool)}
								<Chip tone="muted">{tool}</Chip>
							{/each}
						</div>
					</section>
				{/if}

				{#if INFO_CONTENT.awards.length}
					<section class="about-panel" aria-labelledby="about-awards">
						<Corners size={GRID_SIZE} />
						<Text id="about-awards" variant="meta" tone="muted">Awards</Text>
						<div class="about-tags">
							{#each INFO_CONTENT.awards as award (award)}
								<Chip tone="live">{award}</Chip>
							{/each}
						</div>
					</section>
				{/if}

				<section class="about-panel" aria-labelledby="about-links">
					<Corners size={GRID_SIZE} />
					<Text id="about-links" variant="meta" tone="muted">Elsewhere</Text>
					<div class="about-links">
						{#each INFO_CONTENT.links as link (link.href)}
							<Link href={link.href} external direction="next">{link.label}</Link>
						{/each}
					</div>
				</section>
			</div>
		</div>
	</div>

	<div class="about-footer">
		<PageBar tag="footer">
			<Link href="/" tone="muted" direction="back">Home</Link>
			<nav class="about-nav" aria-label="Footer navigation">
				<Link href="/works" tone="muted">Work</Link>
				<Link href="/blog" tone="muted">Notes</Link>
				{#each LEGAL_LINKS as link (link.href)}
					<Link href={link.href} tone="muted">{link.label}</Link>
				{/each}
			</nav>
		</PageBar>
	</div>
</main>

<style>
	.about-page {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		width: calc(var(--grid) * 47);
		max-width: 100%;
		margin: 0 auto;
		padding: var(--grid);
		box-sizing: border-box;
	}

	.about-nav {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		flex-wrap: wrap;
		gap: 0 18px;
		min-height: var(--grid);
	}

	.about-hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--grid);
		margin-top: calc(var(--grid) * 2);
		padding: calc(var(--grid) * 2) 0;
	}

	.about-wordmark {
		display: flex;
		justify-content: center;
		width: 100%;
		user-select: none;
	}

	.about-mobile-title {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		position: relative;
		display: none;
		width: 100%;
		box-sizing: border-box;
		padding: var(--grid);
		background: var(--site-bg, #050508);
	}

	.about-layout {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--grid);
		align-items: stretch;
	}

	.about-portrait {
		display: flex;
		min-width: 0;
		margin: 0;
	}

	@media (min-width: 1181px) {
		.about-portrait :global(.ui-cover) {
			height: 100%;
		}

		.about-portrait :global(.ui-cover__mid img) {
			height: 100%;
			object-fit: cover;
			object-position: center 32%;
		}
	}

	.about-content {
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		min-width: 0;
	}

	.about-details {
		display: grid;
		flex: 1 1 auto;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--grid);
		align-items: stretch;
	}

	.about-footer {
		padding-top: calc(var(--grid) * 2);
	}

	.about-panel {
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
		min-width: 0;
		padding: var(--grid);
		box-sizing: border-box;
		background: var(--site-surface, #08080c);
	}

	.about-panel--bio {
		gap: calc(var(--grid) / 2);
	}

	.about-panel__head {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0;
		width: 100%;
	}

	.about-copy {
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		width: 100%;
		padding-top: var(--grid);
		border-top: 1px dotted color-mix(in srgb, var(--site-live, #ff3b30) 24%, transparent);
	}

	.about-copy :global(.field-text) {
		width: 100%;
		line-height: var(--grid);
	}

	.about-tags,
	.about-links {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 12px;
		width: 100%;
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
		.about-page {
			width: calc(var(--grid) * 35);
		}

		.about-layout {
			grid-template-columns: minmax(0, 1fr);
			align-items: start;
		}

		.about-portrait {
			width: min(100%, calc(var(--grid) * 15));
			margin: 0 auto;
		}
	}

	@media (max-width: 880px) {
		.about-page {
			width: calc(var(--grid) * 31);
		}

		.about-details {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 760px) {
		.about-page {
			width: calc(var(--grid) * 14);
		}

		.about-wordmark {
			display: none;
		}

		.about-mobile-title {
			display: block;
		}

		.about-portrait {
			width: 100%;
		}
	}
</style>

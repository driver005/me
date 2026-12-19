<script lang="ts">
	import Chip from '$lib/components/Chip.svelte';
	import Glyph from '$lib/components/Glyph.svelte';
	import Heading from '$lib/components/Heading.svelte';
	import Link from '$lib/components/Link.svelte';
	import PageBar from '$lib/components/PageBar.svelte';
	import Text from '$lib/components/Text.svelte';
	import { INFO_CONTENT } from '$lib/three/info/info-content';
	import { m } from '$lib/paraglide/messages';
	import { GRID_SIZE } from '$lib/const/grid';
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
			<Link href="/marks" tone="muted">Marks</Link>
		</nav>
	</PageBar>

	<section class="about-hero">
		<div class="about-glyph">
			<Glyph text="ABOUT" cell={GRID_SIZE} label="About" />
		</div>
		<h1 class="sr-only">{m['about.meta']()}</h1>
		<Heading level={2} size="section">Adrián Fernández</Heading>
	</section>

	<section class="about-copy" aria-label="Biography">
		{#each INFO_CONTENT.paragraphs as paragraph (paragraph)}
			<Text tag="p" variant="body">{paragraph}</Text>
		{/each}
	</section>

	{#if INFO_CONTENT.tools.length}
		<section class="about-block" aria-labelledby="about-tools">
			<Text id="about-tools" variant="meta" tone="muted">Tools</Text>
			<div class="about-tags">
				{#each INFO_CONTENT.tools as tool (tool)}
					<Chip tone="muted">{tool}</Chip>
				{/each}
			</div>
		</section>
	{/if}

	{#if INFO_CONTENT.awards.length}
		<section class="about-block" aria-labelledby="about-awards">
			<Text id="about-awards" variant="meta" tone="muted">Awards</Text>
			<div class="about-tags">
				{#each INFO_CONTENT.awards as award (award)}
					<Chip tone="live">{award}</Chip>
				{/each}
			</div>
		</section>
	{/if}

	<section class="about-block" aria-labelledby="about-links">
		<Text id="about-links" variant="meta" tone="muted">Elsewhere</Text>
		<div class="about-links">
			{#each INFO_CONTENT.links as link (link.href)}
				<Link href={link.href} external direction="next">{link.label}</Link>
			{/each}
		</div>
	</section>
</main>

<style>
	.about-page {
		width: calc(var(--grid) * 40);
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
		align-items: flex-start;
		gap: var(--grid);
		padding: calc(var(--grid) * 3) 0;
	}

	.about-glyph {
		width: 100%;
		max-width: calc(var(--grid) * 29);
		user-select: none;
	}

	.about-copy {
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		width: min(100%, calc(var(--grid) * 27));
	}

	.about-block {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--grid);
		margin-top: var(--grid);
	}

	.about-tags,
	.about-links {
		display: flex;
		flex-wrap: wrap;
		gap: 0 18px;
	}

	@media (max-width: 1040px) {
		.about-page {
			width: calc(var(--grid) * 36);
		}
	}

	@media (max-width: 920px) {
		.about-page {
			width: calc(var(--grid) * 30);
		}
	}

	@media (max-width: 760px) {
		.about-page {
			width: calc(var(--grid) * 14);
		}

		.about-glyph {
			display: none;
		}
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
</style>

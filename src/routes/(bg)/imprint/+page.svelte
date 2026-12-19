<script lang="ts">
	import Corners from '$lib/components/Corners.svelte';
	import Glyph from '$lib/components/Glyph.svelte';
	import Heading from '$lib/components/Heading.svelte';
	import Link from '$lib/components/Link.svelte';
	import PageBar from '$lib/components/PageBar.svelte';
	import Text from '$lib/components/Text.svelte';
	import SvelteSeo from 'svelte-seo';
	import { m } from '$lib/paraglide/messages';
	import { GRID_SIZE } from '$lib/design/grid';
</script>

<svelte:head>
	<SvelteSeo
		title={m['seo.imprint.title']()}
		description={m['seo.imprint.description']()}
		keywords={m['seo.keywords']()}
		canonical={`${m.url()}/imprint`}
		openGraph={{
			title: m['seo.imprint.title'](),
			description: m['seo.imprint.description'](),
			url: `${m.url()}/imprint`,
			type: 'website',
			images: [{ url: `${m.url()}${m['assets.seo_preview']()}`, width: 800, height: 600, alt: m['seo.og_image_alt']() }],
			site_name: m['seo.author']()
		}}
		twitter={{
			card: 'summary_large_image',
			site: m['seo.twitter_handle'](),
			title: m['seo.imprint.title'](),
			description: m['seo.imprint.description'](),
			image: `${m.url()}${m['assets.seo_preview']()}`
		}}
	/>
</svelte:head>

<main class="legal-page grid-page" style={`--grid:${GRID_SIZE}px`}>
	<PageBar tag="header">
		<Link href="/" tone="muted" direction="back">Home</Link>
		<nav class="legal-nav" aria-label="Legal navigation">
			<Link href="/about" tone="muted">About</Link>
			<Link href="/imprint" tone="live">Imprint</Link>
			<Link href="/privacy" tone="muted">Privacy</Link>
		</nav>
	</PageBar>

	<section class="legal-hero" aria-labelledby="legal-title">
		<div class="legal-mobile-title">
			<Corners size={GRID_SIZE} />
			<Heading level={1} size="display">{m['imprint.title']()}</Heading>
		</div>
		<div class="legal-wordmark">
			<Glyph text="IMPRINT" cell={GRID_SIZE} label={m['imprint.title']()} />
		</div>
		<h1 id="legal-title" class="sr-only">{m['imprint.title']()}</h1>
	</section>

	<section class="legal-panel">
		<Corners size={GRID_SIZE} />
		<Text tag="p" variant="meta" tone="muted">{m['imprint.description']()}</Text>

		<div class="legal-body">
			<section>
				<Text variant="meta" tone="muted">{m['imprint.responsible']()}</Text>
				<Text tag="p" variant="body">{m['imprint.address_line1']()}</Text>
				<Text tag="p" variant="body">{m['imprint.address_line2']()}</Text>
			</section>

			<section>
				<Text variant="meta" tone="muted">{m['imprint.contact']()}</Text>
				<Link href={`mailto:${m['imprint.email']()}`} direction="next">{m['imprint.email']()}</Link>
			</section>

			<section>
				<Text variant="meta" tone="muted">{m['imprint.disclaimer_title']()}</Text>
				<Text tag="p" variant="body">{m['imprint.disclaimer_liability']()}</Text>
				<Text tag="p" variant="body" tone="muted">{m['imprint.disclaimer_liability_text']()}</Text>
				<Text tag="p" variant="body">{m['imprint.disclaimer_links']()}</Text>
				<Text tag="p" variant="body" tone="muted">{m['imprint.disclaimer_links_text']()}</Text>
				<Text tag="p" variant="body">{m['imprint.disclaimer_copyright']()}</Text>
				<Text tag="p" variant="body" tone="muted">{m['imprint.disclaimer_copyright_text']()}</Text>
			</section>
		</div>
	</section>
</main>

<style>
	.legal-page {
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

	.legal-nav {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		flex-wrap: wrap;
		gap: 0 18px;
		min-height: var(--grid);
	}

	.legal-hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--grid);
		margin-top: calc(var(--grid) * 2);
		padding: calc(var(--grid) * 2) 0;
	}

	.legal-wordmark {
		display: flex;
		justify-content: center;
		width: 100%;
		user-select: none;
	}

	.legal-mobile-title {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		position: relative;
		display: none;
		width: 100%;
		box-sizing: border-box;
		padding: var(--grid);
		background: var(--site-bg, #050508);
	}

	.legal-panel {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--grid);
		margin-top: calc(var(--grid) * 2);
		padding: var(--grid);
		box-sizing: border-box;
		background: var(--site-bg, #050508);
	}

	.legal-panel :global(.field-text) {
		width: 100%;
	}

	.legal-body {
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		width: 100%;
	}

	.legal-body section {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0;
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
		.legal-page {
			width: calc(var(--grid) * 35);
		}
	}

	@media (max-width: 880px) {
		.legal-page {
			width: calc(var(--grid) * 31);
		}
	}

	@media (max-width: 760px) {
		.legal-page {
			width: calc(var(--grid) * 14);
		}

		.legal-wordmark {
			display: none;
		}

		.legal-mobile-title {
			display: block;
		}
	}
</style>

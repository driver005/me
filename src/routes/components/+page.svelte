<script lang="ts">
	import Button from '$lib/components/Button.svelte';
	import Cell from '$lib/components/Cell.svelte';
	import Checkbox from '$lib/components/Checkbox.svelte';
	import Chip from '$lib/components/Chip.svelte';
	import Corners from '$lib/components/Corners.svelte';
	import Cover from '$lib/components/Cover.svelte';
	import FileInput from '$lib/components/FileInput.svelte';
	import Glyph from '$lib/components/Glyph.svelte';
	import GridBackdrop from '$lib/components/GridBackdrop.svelte';
	import Heading from '$lib/components/Heading.svelte';
	import Input from '$lib/components/Input.svelte';
	import Link from '$lib/components/Link.svelte';
	import PageBar from '$lib/components/PageBar.svelte';
	import ListRow from '$lib/components/ListRow.svelte';
	import Panel from '$lib/components/Panel.svelte';
	import PostCard from '$lib/components/PostCard.svelte';
	import Prose from '$lib/components/Prose.svelte';
	import Status from '$lib/components/Status.svelte';
	import Stripe from '$lib/components/Stripe.svelte';
	import Text from '$lib/components/Text.svelte';
	import Textarea from '$lib/components/Textarea.svelte';
	import Toast from '$lib/components/Toast.svelte';
	import VideoCard from '$lib/components/VideoCard.svelte';
	import { GRID_SIZE } from '$lib/const/grid';

	let inputValue = $state('');
	let textValue = $state('');
	let checked = $state(false);
	let toastVisible = $state(true);
</script>

<svelte:head>
	<title>Components — Adrián Fernández</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="components-page" style={`--grid:${GRID_SIZE}px`}>
	<GridBackdrop anchorSelector=".components-inner" />
	<div class="components-inner">
		<PageBar tag="header">
			<Link href="/" tone="muted" direction="back">Home</Link>
			<Text variant="meta" tone="muted">24px grid component standard</Text>
			<nav class="components-nav" aria-label="Component library links">
				<Link href="/write" tone="muted">Write</Link>
				<Link href="/blog" tone="muted">Blog</Link>
			</nav>
		</PageBar>

		<section class="components-hero">
			<Glyph text="PARTS" cell={GRID_SIZE} label="Components" />
			<Heading level={1} size="title">Components.</Heading>
		</section>

		<section class="specimen-grid">
			<Panel labelledby="spec-buttons">
				<Text id="spec-buttons" variant="meta" tone="red">01 / Button</Text>
				<div class="row">
					<Button label="Continue" variant="solid" onclick={() => {}} />
					<Button label="Publish" variant="outline" onclick={() => {}} />
					<Button label="Refresh" variant="ghost" onclick={() => {}} />
					<Button label="Disabled" variant="outline" disabled />
				</div>
			</Panel>

			<Panel labelledby="spec-fields">
				<Text id="spec-fields" variant="meta" tone="red">02 / Input · Textarea</Text>
				<Input label="Search notes" bind:value={inputValue} placeholder="title, tag, topic…" />
				<Textarea label="Note" bind:value={textValue} placeholder="A tiny message…" />
			</Panel>

			<Panel labelledby="spec-choice">
				<Text id="spec-choice" variant="meta" tone="red">03 / Checkbox · File</Text>
				<Checkbox label="Remember on this browser" bind:checked={checked} />
				<FileInput label="Upload cover" accept="image/*" />
			</Panel>

			<Panel labelledby="spec-feedback">
				<Text id="spec-feedback" variant="meta" tone="red">04 / Status · Toast</Text>
				<Status kind="idle" text="Checking token…" />
				<Status kind="ok" text="Connected to driver005/me." />
				<Status kind="error" text="Bad credentials — check the token." />
				{#if toastVisible}
					<Toast kind="ok" text="Mark saved to the field." ondismiss={() => (toastVisible = false)} />
				{:else}
					<Button label="Show toast" size="sm" variant="ghost" onclick={() => (toastVisible = true)} />
				{/if}
			</Panel>

			<Panel labelledby="spec-cells">
				<Text id="spec-cells" variant="meta" tone="red">05 / Cell · Corners · Stripe</Text>
				<div class="cell-row"><Cell plus /><Cell plus={false} /><Cell plus={false} vertical /></div>
				<Stripe count={8} label="Stripe sample" />
				<div class="corner-box"><Corners size={GRID_SIZE} /><Text variant="caption">Corners box</Text></div>
			</Panel>

			<Panel labelledby="spec-type">
				<Text id="spec-type" variant="meta" tone="red">06 / Text · Heading · Chip · Link</Text>
				<Heading level={2} size="section">Section heading</Heading>
				<Text variant="body" tone="muted">Body copy on the 24px baseline.</Text>
				<div class="row">
					<Chip>sveltekit</Chip>
					<Chip tone="muted">canvas</Chip>
					<Chip tone="live">design</Chip>
					<Link href="/blog" tone="live" direction="next">Read note</Link>
				</div>
			</Panel>

			<Panel labelledby="spec-flow">
				<Text id="spec-flow" variant="meta" tone="red">07 / ListRow · Prose</Text>
				<ListRow index={0} label="field-grid-portfolio" onclick={() => {}} />
				<ListRow index={1} label="field-grid-portfolio" current onclick={() => {}} />
				<Prose><p>Prose keeps body copy on the grid.</p></Prose>
			</Panel>

			<Panel labelledby="spec-media">
				<Text id="spec-media" variant="meta" tone="red">08 / Cover · VideoCard · PostCard</Text>
				<div class="media-grid">
					<Cover src="/garden-gallery/home.png" alt="Field grid" ratio="2 / 1" />
					<VideoCard id="lkGzhR-Cobs" title="GitHub token setup" href="https://www.youtube.com/watch?v=lkGzhR-Cobs" />
				</div>
				<PostCard
					href="/blog/field-grid-portfolio"
					title="Building the field-grid portfolio"
					description="How the plus/minus field system became the visual language."
					dateLabel="2026-12-10"
					tags={['design', 'canvas']}
					cover="/garden-gallery/home.png"
					index={0}
				/>
			</Panel>
		</section>
	</div>
</div>

<style>
	:global(html),
	:global(body) {
		margin: 0;
	}

	.components-page {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		--field-text: var(--site-text, #f7f5ee);
		position: relative;
		min-height: 100svh;
		background: var(--site-bg, #050508);
		color: var(--site-text, #f7f5ee);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		-webkit-font-smoothing: antialiased;
	}

	.components-inner {
		position: relative;
		z-index: 2;
		width: calc(var(--grid) * 47);
		max-width: 100%;
		margin: 0 auto;
		padding: var(--grid);
		box-sizing: border-box;
	}

	.components-nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0 18px;
	}

	.components-hero {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: calc(var(--grid) * 2);
		padding: calc(var(--grid) * 3) 0;
	}

	.specimen-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--grid);
	}

	.specimen-grid :global(.field-panel) {
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--grid);
		background-color: color-mix(in srgb, var(--field-surface) 92%, transparent);
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 12px;
	}

	.cell-row {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.corner-box {
		position: relative;
		padding: var(--grid);
		background: var(--site-bg, #050508);
	}

	.media-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: calc(var(--grid) * 2);
		width: 100%;
	}

	.components-page :global(.field-input),
	.components-page :global(.field-textarea),
	.components-page :global(.ui-file),
	.components-page :global(.field-stripe),
	.components-page :global(.ui-post-card) {
		width: 100%;
	}

	@media (max-width: 1040px) {
		.components-inner {
			width: calc(var(--grid) * 35);
		}
	}

	@media (max-width: 860px) {
		.components-inner {
			width: calc(var(--grid) * 31);
		}

		.specimen-grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 760px) {
		.components-inner {
			width: calc(var(--grid) * 14);
		}

		.media-grid {
			grid-template-columns: 1fr;
		}
	}
</style>

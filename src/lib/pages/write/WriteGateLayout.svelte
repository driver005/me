<script lang="ts">
	import { GRID_SIZE } from '$lib/design/grid';
	import { onMount } from 'svelte';
	import Corners from '$lib/components/Corners.svelte';
	import Glyph from '$lib/components/Glyph.svelte';
	import Heading from '$lib/components/Heading.svelte';
	import GridBackdrop from '$lib/components/GridBackdrop.svelte';
	import VideoCard from '$lib/components/VideoCard.svelte';
	import TokenGate from './TokenGate.svelte';

	type Status = { kind: 'idle' | 'ok' | 'error'; text: string };
	type Video = { id: string; title: string; href: string };

	let vhRem = $state(0);

	onMount(() => {
		const measure = () => {
			vhRem = window.innerHeight % GRID_SIZE;
		};
		measure();
		window.addEventListener('resize', measure);
		return () => window.removeEventListener('resize', measure);
	});

	let {
		token = $bindable(''),
		remember = $bindable(false),
		loading = false,
		status = { kind: 'idle', text: '' },
		onsubmit,
		videos = []
	}: {
		token?: string;
		remember?: boolean;
		loading?: boolean;
		status?: Status;
		onsubmit?: (event: SubmitEvent) => void;
		videos?: Video[];
	} = $props();
</script>

<div class="write-gate-layout" style={`--grid:${GRID_SIZE}px;--vh-rem:${vhRem}px`}>
	<GridBackdrop anchorSelector=".write-gate-layout__content" />
	<main class="write-gate-layout__main">
		<div class="write-gate-layout__content">
			<div class="write-gate-layout__wordmark">
				<Glyph text="WRITE" cell={GRID_SIZE} label="Write" />
			</div>
			<div class="write-gate-layout__mobile-title"><Corners size={GRID_SIZE} /><Heading level={1} size="display">Write.</Heading></div>
			<TokenGate bind:token bind:remember {loading} {status} {onsubmit} />
		</div>
	</main>
	{#if videos.length}
		<section class="write-gate-layout__videos" aria-label="Markdown and token videos">
			<div class="write-gate-layout__video-grid">
				{#each videos as video (video.id)}
					<VideoCard id={video.id} title={video.title} href={video.href} />
				{/each}
			</div>
		</section>
	{/if}
</div>

<style>
	.write-gate-layout {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);

		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		min-height: 100svh;
		width: 100%;
		background: var(--site-bg, #050508);
		color: var(--site-text, #f7f5ee);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		-webkit-font-smoothing: antialiased;
		overflow-x: hidden;
	}

	.write-gate-layout__main {
		position: relative;
		z-index: 2;
		display: flex;
		align-items: flex-start;
		justify-content: center;
		width: 100%;
		padding: calc(var(--grid) * 2) var(--grid) 0;
		box-sizing: border-box;
	}

	.write-gate-layout__content {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		width: 100%;
		max-width: calc(var(--grid) * 29);
	}

	.write-gate-layout__wordmark {
		width: 100%;
		margin-bottom: calc(var(--grid) * 3);
		user-select: none;
	}

	.write-gate-layout__mobile-title {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		position: relative;
		display: none;
		box-sizing: border-box;
		padding: var(--grid);
		background: var(--site-bg, #050508);
	}

	.write-gate-layout__videos {
		position: relative;
		z-index: 2;
		width: 100%;
		padding: 0 var(--grid) calc(var(--grid) * 2 + var(--vh-rem));
		box-sizing: border-box;
	}

	.write-gate-layout__video-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--grid);
		width: 100%;
		max-width: calc(var(--grid) * 35);
		margin: 0 auto;
	}

	@media (max-width: 860px) {
		.write-gate-layout__video-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 860px) {
		.write-gate-layout__video-grid {
			grid-template-columns: 1fr;
			width: calc(var(--grid) * 14);
			max-width: 100%;
		}
	}

	@media (max-width: 560px) {
		.write-gate-layout__main {
			padding: var(--grid) var(--grid) 0;
		}

		.write-gate-layout__content {
			width: calc(var(--grid) * 14);
			max-width: 100%;
			margin: 0 auto;
		}

		.write-gate-layout__wordmark {
			display: none;
		}

		.write-gate-layout__mobile-title {
			display: block;
			margin-bottom: 24px;
		}
	}
</style>

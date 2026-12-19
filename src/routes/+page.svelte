<script lang="ts">
	import type { PageData } from './$types';
	import BlogIndex from '$lib/components/BlogIndex.svelte';
	import HomeFieldHero from '$lib/components/HomeFieldHero.svelte';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Adrián Fernández — Field Grid Portfolio</title>
	<meta
		name="description"
		content="Adrián Fernández portfolio: selected work, notes and marks on a 24px plus/minus field grid."
	/>
</svelte:head>

<main class="home-combined">
	<HomeFieldHero />
	<BlogIndex posts={data.posts} />
</main>

<style>
	:global(html),
	:global(body) {
		margin: 0;
	}

	.home-combined {
		position: relative;
		background: var(--site-bg, #050508);
		color: var(--site-text, #f7f5ee);
	}
</style>

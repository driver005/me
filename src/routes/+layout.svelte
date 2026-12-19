<script lang="ts">
	import '../app.css';
	import '../lib/design/field-components.css';
	import { type Snippet } from 'svelte';
	import SiteExperience from '$lib/components/shell/site-experience.svelte';
	import Cursor from '$lib/components/Cursor.svelte';
	import { m } from '$lib/paraglide/messages';
	import { social_links } from '$lib/data/site';

	let { children }: { children: Snippet } = $props();

	const jsonLd = {
		'@context': 'https://schema.org',
		'@type': 'Person',
		name: m['footer.copyright'](),
		jobTitle: m['common.job_title'](),
		url: m['links.site_url'](),
		sameAs: Object.values(social_links)
	};
</script>

<SiteExperience />

<!-- {#if !isClonedSite} -->
<!-- 	<img -->
<!-- 		src="/images/mascot/mascot-idle.png" -->
<!-- 		alt="" -->
<!-- 		aria-hidden="true" -->
<!-- 		class="site-mascot fixed bottom-2 sm:bottom-4 right-2 sm:right-4 z-[150] w-14 sm:w-20 pointer-events-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.35)]" -->
<!-- 	/> -->
<!-- {/if} -->

<svelte:head>
	{@html `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`}
</svelte:head>

{@render children()}
<Cursor />

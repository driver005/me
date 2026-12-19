<script lang="ts">
	import { onMount } from 'svelte';
	import SiteIntro from '$lib/design/module/site-intro.svelte';
	import FieldPageTransition from '$lib/design/module/field-page-transition.svelte';
	import SiteMusicControl from '$lib/design/module/site-music-control.svelte';
	import {
		initSiteMusic,
		SITE_INTRO_KEY,
		startSiteMusic
	} from '$lib/audio/site-music';

	let introActive = $state(false);

	onMount(() => {
		initSiteMusic();
		let seen = false;
		try {
			seen = sessionStorage.getItem(SITE_INTRO_KEY) === '1';
		} catch {
			seen = false;
		}
		if (seen) {
			startSiteMusic();
		} else {
			introActive = true;
		}
	});
</script>

<FieldPageTransition />

{#if introActive}
	<SiteIntro onComplete={() => (introActive = false)} />
{/if}

<SiteMusicControl />

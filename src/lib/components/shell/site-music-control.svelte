<script lang="ts">
	import { onMount } from 'svelte';
	import Button from '$lib/components/Button.svelte';
	import {
		SITE_MUSIC_CREDIT,
		subscribeSiteMusic,
		toggleSiteMuted,
		unlockSiteMusic,
		type SiteMusicState
	} from '$lib/audio/site-music';

	let state = $state<SiteMusicState | null>(null);

	onMount(() => subscribeSiteMusic((next) => (state = next)));

	function onClick(): void {
		if (!state) return;
		if (state.blocked && !state.playing) unlockSiteMusic();
		else toggleSiteMuted();
	}
</script>

{#if state?.started}
	<div class="site-sound-wrap">
		<Button
			size="sm"
			variant={state.blocked && !state.playing ? 'solid' : 'ghost'}
			label={state.muted || (state.blocked && !state.playing) ? 'Muted' : 'Sound'}
			onclick={onClick}
			title={`${state.blocked && !state.playing ? 'Click to start sound' : state.muted ? 'Unmute site music' : 'Mute site music'} — Music: ${SITE_MUSIC_CREDIT}`}
			aria-label={state.blocked && !state.playing
				? 'Click for sound'
				: state.muted
					? 'Unmute site music'
					: 'Mute site music'}
		/>
	</div>
{/if}

<style>
	.site-sound-wrap {
		position: fixed;
		right: 14px;
		bottom: 14px;
		z-index: 320;
	}

	.site-sound-wrap :global(.field-button) {
		--field-live: var(--work-chrome-live, var(--site-live, #ff3b30));
		--field-ink: var(--work-chrome-ink, var(--site-ink, #050508));
		--field-text: var(--work-chrome-text, var(--site-text, #f7f5ee));
	}
</style>

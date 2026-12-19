<script lang="ts">
	import { GRID_SIZE } from '$lib/design/grid';
	import Text from './Text.svelte';

	let {
		kind = 'idle',
		text
	}: {
		kind?: 'idle' | 'ok' | 'error';
		text: string;
	} = $props();
</script>

{#if text}
	<p class="field-status is-{kind}" role="status" style={`--grid:${GRID_SIZE}px`}>
		<Text
			tag="span"
			variant="body"
			tone={kind === 'ok' ? 'ok' : kind === 'error' ? 'error' : 'muted'}
		>
			{text}
		</Text>
	</p>
{/if}

<style>
	.field-status {
		margin: 0;
		min-height: var(--grid);
		word-break: break-word;
	}
</style>

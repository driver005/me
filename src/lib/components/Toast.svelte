<script lang="ts">
	import Button from './Button.svelte';
	let {
		kind = 'idle',
		text,
		ondismiss
	}: {
		kind?: 'idle' | 'ok' | 'error';
		text: string;
		ondismiss?: () => void;
	} = $props();
</script>

{#if text}
	<div class="ui-toast is-{kind}" role="status" aria-live="polite">
		<span class="ui-toast__mark" aria-hidden="true">+</span>
		<span class="ui-toast__text">{text}</span>
		{#if ondismiss}
			<Button size="sm" variant="ghost" label="×" aria-label="Dismiss message" onclick={ondismiss} />
		{/if}
	</div>
{/if}

<style>
	.ui-toast {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: var(--grid, 24px);
		padding: 6px 10px;
		box-sizing: border-box;
		background: var(--field-surface, #08080c);
		color: var(--field-text, #f7f5ee);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 11px;
		line-height: var(--grid, 24px);
	}

	.ui-toast__mark {
		color: var(--field-live, #ff3b30);
		font-weight: 700;
	}

	.ui-toast.is-ok .ui-toast__mark {
		color: #9ee6b1;
	}

	.ui-toast.is-error .ui-toast__mark,
	.ui-toast.is-error .ui-toast__text {
		color: var(--site-live, #ff3b30);
	}

</style>

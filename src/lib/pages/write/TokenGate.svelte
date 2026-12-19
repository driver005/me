<script lang="ts">
	import Button from '$lib/components/Button.svelte';
	import Checkbox from '$lib/components/Checkbox.svelte';
	import Input from '$lib/components/Input.svelte';
	import Status from '$lib/components/Status.svelte';
	import { GRID_SIZE } from '$lib/design/grid';

	type GateStatus = { kind: 'idle' | 'ok' | 'error'; text: string };

	let {
		token = $bindable(''),
		remember = $bindable(false),
		loading = false,
		status = { kind: 'idle', text: '' },
		onsubmit
	}: {
		token?: string;
		remember?: boolean;
		loading?: boolean;
		status?: GateStatus;
		onsubmit?: (event: SubmitEvent) => void;
	} = $props();
</script>

<form class="token-gate" {onsubmit} novalidate style={`--grid:${GRID_SIZE}px`}>
	<Input
		label="GitHub token"
		type="password"
		size="lg"
		bind:value={token}
		placeholder="github_pat_…"
		autocomplete="off"
		spellcheck="false"
	/>
	<Button
		label={loading ? 'Checking' : 'Continue'}
		variant="solid"
		type="submit"
		disabled={loading || !token.trim()}
	/>
	<Checkbox label="Remember on this browser" bind:checked={remember} />
	<Status kind={status.kind} text={status.text} />
</form>

<style>
	.token-gate {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--grid);
		width: 100%;
	}
</style>

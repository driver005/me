<script module>
	import preview from '../../../.storybook/preview';
	import Status from './Status.svelte';

	const { Story } = preview.meta({
		title: 'Components/Status',
		component: Status,
		tags: ['autodocs'],
		args: { kind: 'idle', text: 'Checking token…' }
	});
</script>

<Story name="Idle" args={{ kind: 'idle', text: 'Checking token…' }} />
<Story name="Success" args={{ kind: 'ok', text: 'Connected to driver005/me (4 posts).' }} />
<Story name="Error" args={{ kind: 'error', text: 'Bad credentials — check the token and try again.' }} />

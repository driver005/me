<script module>
	import preview from '../../../../.storybook/preview';
	import TokenGate from './TokenGate.svelte';

	const { Story } = preview.meta({
		title: 'Gate/TokenGate',
		component: TokenGate,
		tags: ['autodocs'],
		args: {
			token: '',
			remember: false,
			loading: false,
			status: { kind: 'idle', text: '' }
		}
	});
</script>

<Story name="Empty" />
<Story name="Ready" args={{ token: 'github_pat_example', remember: true }} />
<Story name="Checking" args={{ token: 'github_pat_example', loading: true }} />
<Story name="Error" args={{ token: 'github_pat_bad', status: { kind: 'error', text: 'Bad credentials — check the token and try again.' } }} />

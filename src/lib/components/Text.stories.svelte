<script module>
	import preview from '../../../.storybook/preview';
	import Text from './Text.svelte';

	const { Story } = preview.meta({
		title: 'Components/Text',
		component: Text,
		tags: ['autodocs'],
		argTypes: {
			variant: { control: 'inline-radio', options: ['label', 'caption', 'body', 'meta'] },
			tone: { control: 'inline-radio', options: ['default', 'muted', 'red', 'ok', 'error'] },
			tag: { control: 'inline-radio', options: ['span', 'p', 'strong'] }
		},
		args: { tag: 'span', variant: 'label', tone: 'default' }
	});
</script>

<Story name="Label">GitHub token</Story>
<Story name="Caption" args={{ variant: 'caption' }}>GitHub token setup</Story>
<Story name="Meta" args={{ variant: 'meta', tone: 'muted' }}>2026-12-18 · design / canvas</Story>
<Story name="Red accent" args={{ tone: 'red', variant: 'meta' }}>Read note</Story>
<Story name="Success" args={{ tone: 'ok', variant: 'body' }}>Connected to driver005/me.</Story>
<Story name="Error" args={{ tone: 'error', variant: 'body' }}>Bad credentials — check the token and try again.</Story>

<script module>
	import preview from '../../../.storybook/preview';
	import Button from './Button.svelte';

	const { Story } = preview.meta({
		title: 'Components/Button',
		component: Button,
		tags: ['autodocs'],
		argTypes: {
			variant: { control: 'inline-radio', options: ['solid', 'outline', 'ghost'] },
			size: { control: 'inline-radio', options: ['sm', 'md'] }
		},
		args: { label: 'Continue', variant: 'solid', size: 'md', disabled: false }
	});
</script>

<Story name="Solid" />
<Story name="Outline" args={{ variant: 'outline', label: 'Publish' }} />
<Story name="Ghost" args={{ variant: 'ghost', label: 'Refresh' }} />
<Story name="Small" args={{ size: 'sm', label: '+ New' }} />
<Story name="Disabled" args={{ variant: 'outline', label: 'Publish', disabled: true }} />
<Story name="Plus click" args={{ variant: 'solid', label: 'Continue' }} />

<script module>
	import preview from '../../../.storybook/preview';
	import Input from './Input.svelte';

	const { Story } = preview.meta({
		title: 'Components/Input',
		component: Input,
		tags: ['autodocs'],
		argTypes: {
			size: { control: 'inline-radio', options: ['md', 'lg'] }
		},
		args: {
			label: 'Title',
			placeholder: 'Post title',
			value: '',
			size: 'md',
			disabled: false
		}
	});
</script>

<Story name="Default" args={{ value: 'A field-grid portfolio' }} />
<Story name="Token" args={{ label: 'GitHub token', type: 'password', size: 'lg', placeholder: 'github_pat_…', value: '' }} />
<Story name="Date" args={{ label: 'Date', type: 'date', value: '2026-12-18' }} />
<Story name="Disabled" args={{ label: 'Slug / filename', value: 'field-grid-portfolio', disabled: true }} />

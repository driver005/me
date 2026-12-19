<script module>
	import preview from '../../../.storybook/preview';
	import Checkbox from './Checkbox.svelte';

	const { Story } = preview.meta({
		title: 'Components/Checkbox',
		component: Checkbox,
		tags: ['autodocs'],
		args: { label: 'Remember on this browser', checked: false }
	});
</script>

<Story name="Unchecked" />
<Story name="Checked" args={{ checked: true }} />
<Story name="Draft" args={{ label: 'Draft — hidden from production', checked: false }} />

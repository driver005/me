<script module>
	import preview from '../../../.storybook/preview';
	import Heading from './Heading.svelte';
	const { Story } = preview.meta({ title: 'Components/Heading', component: Heading, tags: ['autodocs'], args: { level: 1, size: 'title' } });
</script>
<Story name="Title">Notes</Story>
<Story name="Display" args={{ size: 'display' }}>WRITE</Story>
<Story name="Section" args={{ level: 2, size: 'section' }}>One grid, many surfaces</Story>

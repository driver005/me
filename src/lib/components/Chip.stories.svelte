<script module>
	import preview from '../../../.storybook/preview';
	import Chip from './Chip.svelte';
	const { Story } = preview.meta({ title: 'Components/Chip', component: Chip, tags: ['autodocs'], args: { tone: 'default', active: false } });
</script>
<Story name="Tag">sveltekit</Story>
<Story name="Active" args={{ active: true }}>Notes</Story>
<Story name="Muted" args={{ tone: 'muted' }}>canvas</Story>

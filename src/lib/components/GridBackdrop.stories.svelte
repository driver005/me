<script module>
	import preview from '../../../.storybook/preview';
	import GridBackdrop from './GridBackdrop.svelte';

	const { Story } = preview.meta({
		title: 'Components/GridBackdrop',
		component: GridBackdrop,
		tags: ['autodocs'],
		parameters: { layout: 'fullscreen' }
	});
</script>

<Story name="Dark field" args={{ isLight: false }} />

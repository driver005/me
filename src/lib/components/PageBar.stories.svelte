<script module>
	import preview from '../../../.storybook/preview';
	import PageBar from './PageBar.svelte';

	const { Story } = preview.meta({
		title: 'Components/PageBar',
		component: PageBar,
		tags: ['autodocs'],
		args: { tag: 'header' }
	});
</script>

<Story name="Header">
	<span>Home</span><span>Work · Blog · Write</span>
</Story>
<Story name="Footer" args={{ tag: 'footer' }}>
	<span>All notes</span><span>Write a note</span>
</Story>

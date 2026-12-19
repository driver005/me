<script module>
	import preview from '../../../.storybook/preview';
	import Prose from './Prose.svelte';
	const { Story } = preview.meta({ title: 'Components/Prose', component: Prose, tags: ['autodocs'] });
</script>
<Story name="Article">
	<h2>One grid, many surfaces</h2>
	<p>The field grid started as a simple constraint: every piece of the portfolio should be built from the same 24px plus and minus cells.</p>
	<ul><li>First note</li><li>Second note</li></ul>
</Story>

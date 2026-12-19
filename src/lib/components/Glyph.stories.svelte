<script module>
	import preview from '../../../.storybook/preview';
	import Glyph from './Glyph.svelte';

	const { Story } = preview.meta({
		title: 'Components/Glyph',
		component: Glyph,
		tags: ['autodocs'],
		args: { text: 'WRITE', cell: 16 }
	});
</script>

<Story name="Large word" args={{ text: 'WRITE', cell: 20 }} />
<Story name="Two lines" args={{ text: 'GitHub\nToken', cell: 8 }} />
<Story name="Micro label" args={{ text: 'Continue →', cell: 4 }} />

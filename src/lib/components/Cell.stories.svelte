<script module>
	import preview from '../../../.storybook/preview';
	import Cell from './Cell.svelte';

	const { Story } = preview.meta({
		title: 'Components/Cell',
		component: Cell,
		tags: ['autodocs'],
		args: { plus: true, size: 24, pulse: false }
	});
</script>

<Story name="Plus cell" />
<Story name="Minus cell" args={{ plus: false }} />
<Story name="Vertical minus cell" args={{ plus: false, vertical: true }} />
<Story name="Large plus" args={{ size: 48 }} />
<Story name="Pulse" args={{ pulse: true }} />

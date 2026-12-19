<script module>
	import preview from '../../../.storybook/preview';
	import ListRow from './ListRow.svelte';
	const { Story } = preview.meta({ title: 'Components/ListRow', component: ListRow, tags: ['autodocs'], args: { index: 0, label: 'field-grid-portfolio', current: false, disabled: false } });
</script>
<Story name="Default" />
<Story name="Current" args={{ current: true }} />
<Story name="Second" args={{ index: 1, label: 'field-grid-portfolio' }} />

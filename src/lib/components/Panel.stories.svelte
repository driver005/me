<script module>
	import preview from '../../../.storybook/preview';
	import Panel from './Panel.svelte';
	import Glyph from './Glyph.svelte';

	const { Story } = preview.meta({
		title: 'Components/Panel',
		component: Panel,
		tags: ['autodocs']
	});
</script>

<Story name="Default" args={{ labelledby: 'panel-story-title' }}>
	<div style="max-width: 560px; padding: 10px;">
		<div id="panel-story-title" style="margin-bottom: 14px;">
			<Glyph text="FIELD PANEL" cell={8} />
		</div>
		<p style="margin: 0; color: rgba(247,245,238,.68); font-size: 11px; line-height: 1.65;">A field-grid zone. Corner cells are 24px plus-field squares; the minute minus marks come from the shared 24px field surface.</p>
	</div>
</Story>

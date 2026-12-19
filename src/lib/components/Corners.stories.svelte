<script module>
	import preview from '../../../.storybook/preview';
	import Corners from './Corners.svelte';

	const { Story } = preview.meta({
		title: 'Components/Corners',
		component: Corners,
		tags: ['autodocs'],
		args: { size: 24, burst: false }
	});
</script>

<Story name="Plus-field corners">
	<div style="position: relative; width: 360px; height: 150px; padding: 28px; box-sizing: border-box; background: #08080c; color: #f7f5ee; font-size: 10px;">
		<Corners size={24} />
		<p style="margin: 0; color: rgba(247,245,238,.7);">Four 24px plus-field cells mark the corners.</p>
	</div>
</Story>
<Story name="Compact corners" args={{ size: 12 }}>
	<div style="position: relative; width: 260px; height: 110px; padding: 24px; box-sizing: border-box; background: #08080c; color: #f7f5ee; font-size: 10px;">
		<Corners size={12} />
		<p style="margin: 0; color: rgba(247,245,238,.7);">Compact 12px corner cells for dense panels.</p>
	</div>
</Story>

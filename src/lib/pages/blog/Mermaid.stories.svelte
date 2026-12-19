<script module>
	import preview from '../../../../.storybook/preview';
	import Mermaid from './Mermaid.svelte';

	const { Story } = preview.meta({
		title: 'Components/Mermaid',
		component: Mermaid,
		tags: ['autodocs'],
		args: {
			chart: 'flowchart LR\n  A[Markdown] --> B[mdsvex]\n  B --> C[Svelte]',
			label: 'Flow diagram'
		}
	});
</script>

<Story name="Flow" />
<Story name="Sequence" args={{ chart: 'sequenceDiagram\n  User->>Blog: Open note\n  Blog->>Mermaid: Render diagram\n  Mermaid-->>Blog: SVG', label: 'Sequence diagram' }} />

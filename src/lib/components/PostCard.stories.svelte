<script module>
	import preview from '../../../.storybook/preview';
	import PostCard from './PostCard.svelte';
	const args = { href: '/blog/field-grid-portfolio', title: 'Building the field-grid portfolio', description: 'How the plus/minus field system became the visual language for the works index, marks, and test pages.', dateLabel: '2026-12-10', tags: ['sveltekit', 'canvas', 'design'], cover: '/garden-gallery/home.png', index: 0 };
	const { Story } = preview.meta({ title: 'Components/PostCard', component: PostCard, tags: ['autodocs'], args });
</script>
<Story name="Card" />
<Story name="Featured" args={{ featured: true }} />

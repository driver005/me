<script module>
	import preview from '../../../.storybook/preview';
	import Cover from './Cover.svelte';
	const { Story } = preview.meta({ title: 'Components/Cover', component: Cover, tags: ['autodocs'], args: { src: '/garden-gallery/home.png', alt: 'Field grid cover', ratio: '16 / 9' } });
</script>
<Story name="Default" />
<Story name="Wide" args={{ ratio: '21 / 9' }} />

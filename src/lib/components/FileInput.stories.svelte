<script module>
	import preview from '../../../.storybook/preview';
	import FileInput from './FileInput.svelte';
	const { Story } = preview.meta({ title: 'Components/FileInput', component: FileInput, tags: ['autodocs'], args: { label: 'Upload cover', accept: 'image/*' } });
</script>
<Story name="Default" />
<Story name="With file" args={{ value: '/blog/cover.png' }} />

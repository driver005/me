<script module>
	import preview from '../../../.storybook/preview';
	import Toast from './Toast.svelte';
	const { Story } = preview.meta({ title: 'Components/Toast', component: Toast, tags: ['autodocs'], args: { kind: 'ok', text: 'Mark saved to the field.' } });
</script>
<Story name="Success" />
<Story name="Error" args={{ kind: 'error', text: 'Could not save the mark.' }} />

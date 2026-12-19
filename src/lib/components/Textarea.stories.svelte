<script module>
	import preview from '../../../.storybook/preview';
	import Textarea from './Textarea.svelte';
	const { Story } = preview.meta({ title: 'Components/Textarea', component: Textarea, tags: ['autodocs'], args: { label: 'Note', value: '', rows: 2, placeholder: 'A tiny message…' } });
</script>
<Story name="Empty" />
<Story name="With value" args={{ value: 'Leave a mark on the field.' }} />
<Story name="Error" args={{ error: 'Note is too long.' }} />

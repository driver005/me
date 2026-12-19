<script module>
	import preview from '../../../.storybook/preview';
	import Link from './Link.svelte';

	const { Story } = preview.meta({
		title: 'Components/Link',
		component: Link,
		tags: ['autodocs'],
		argTypes: {
			direction: { control: 'inline-radio', options: ['back', 'next'] },
			tone: { control: 'inline-radio', options: ['default', 'muted', 'live'] }
		},
		args: { href: '/blog', direction: 'back', tone: 'default', underline: false, external: false }
	});
</script>

<Story name="Back">All notes</Story>
<Story name="Next" args={{ direction: 'next', tone: 'live' }}>Read note</Story>
<Story name="Muted" args={{ tone: 'muted' }}>Home</Story>
<Story name="Underline" args={{ underline: true }}>Adrián Fernández</Story>

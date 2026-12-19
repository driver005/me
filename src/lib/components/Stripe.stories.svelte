<script module>
	import preview from '../../../.storybook/preview';
	import Stripe from './Stripe.svelte';

	const { Story } = preview.meta({
		title: 'Components/Stripe',
		component: Stripe,
		tags: ['autodocs'],
		args: { count: 12, size: 24 }
	});
</script>

<Story name="Default" />
<Story name="Short" args={{ count: 6 }} />
<Story name="Long row" args={{ count: 24 }} />

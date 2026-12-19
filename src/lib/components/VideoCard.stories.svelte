<script module>
	import preview from '../../../.storybook/preview';
	import VideoCard from './VideoCard.svelte';

	const { Story } = preview.meta({
		title: 'Components/VideoCard',
		component: VideoCard,
		tags: ['autodocs'],
		args: {
			title: 'GitHub token setup',
			href: 'https://www.youtube.com/watch?v=lkGzhR-Cobs',
		},
		parameters: { layout: 'centered' }
	});
</script>

<Story name="Ring tile" />
<Story name="Video id" args={{ id: 'lkGzhR-Cobs' }} />

<script module>
	import preview from '../../../../.storybook/preview';
	import WriteGateLayout from './WriteGateLayout.svelte';

	const videos = [
		{ id: 'lkGzhR-Cobs', title: 'GitHub token setup', href: 'https://www.youtube.com/watch?v=lkGzhR-Cobs' },
		{ id: 'LxeclcePg-c', title: 'Markdown on GitHub', href: 'https://www.youtube.com/watch?v=LxeclcePg-c' },
		{ id: '_PPWWRV6gbA', title: 'Markdown crash course', href: 'https://www.youtube.com/watch?v=_PPWWRV6gbA' }
	];

	const { Story } = preview.meta({
		title: 'Page/Write Token Gate',
		component: WriteGateLayout,
		tags: ['autodocs'],
		parameters: { layout: 'fullscreen' },
		args: {
			token: '',
			remember: false,
			loading: false,
			status: { kind: 'idle', text: '' },
			videos
		}
	});
</script>

<Story name="Stitch screen" />
<Story name="Error state" args={{ token: 'github_pat_bad', status: { kind: 'error', text: 'Bad credentials — check the token and try again.' } }} />

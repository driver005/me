<script module>
	import preview from '../../../../.storybook/preview';
	import Quiz from './Quiz.svelte';

	const { Story } = preview.meta({
		title: 'Components/Quiz',
		component: Quiz,
		tags: ['autodocs'],
		args: {
			questions: [
				{ question: 'Which grid size does the site use?', options: ['12px', '24px', '32px'], answer: 1, explanation: '24px is shared by every layout surface.' },
				{ question: 'What compiles Markdown into Svelte?', options: ['mdsvex', 'Jekyll', 'Hugo'], answer: 0 }
			]
		}
	});
</script>

<Story name="Default" />

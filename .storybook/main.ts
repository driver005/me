import type { StorybookConfig } from '@storybook/sveltekit';

const config: StorybookConfig = {
	stories: ['../src/lib/**/*.stories.@(svelte)'],
	framework: {
		name: '@storybook/sveltekit',
		options: {}
	}
};

export default config;

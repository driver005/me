import { definePreview } from '@storybook/svelte-vite';
import addonDocs from '@storybook/addon-docs';
import addonA11y from '@storybook/addon-a11y';
import './preview.css';
import '../src/lib/design/field-components.css';

export default definePreview({
	addons: [addonDocs(), addonA11y()],
	parameters: {
		layout: 'centered',
		controls: {
			matchers: {
				color: /(background|color)$/i,
				date: /Date$/i
			}
		},
		backgrounds: {
			default: 'field',
			options: {
				field: { name: 'Field', value: '#050508' },
				paper: { name: 'Paper', value: '#f3f2ee' }
			}
		},
		options: {
			storySort: {
				order: ['Components', 'Gate', 'Page']
			}
		}
	}
});

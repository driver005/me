// Real project data, derived from $lib/data's own `works` array (the single source of truth for
// title/client/year/category/img/href) plus the extra fields this engine's Gallery/MediaCarousel need
// that $lib/data doesn't carry yet.
import { works } from '$lib/data/works';
import type { WorkProject } from '$lib/data/types';

export type { WorkProject } from '$lib/data/types';
import { m } from '$lib/paraglide/messages';

/** Fields $lib/data's `works` doesn't carry — full description text, and placeholder
 *  video/color slots (see WorkProject's own TODOs) until real ones exist. */
const WORK_META: Record<string, { description: string; lightColor: string; darkColor: string }> = {
	teclab: {
		description: m['work_content.teclab_description'](),
		lightColor: '#7ba7c9',
		darkColor: '#3d6a8c'
	},
	hhmodle: {
		description: m['work_content.hhmodle_description'](),
		lightColor: '#8fbf8f',
		darkColor: '#3f7a3f'
	},
	congelado: {
		description: m['work_content.congelado_description'](),
		lightColor: '#9c9cc9',
		darkColor: '#54548c'
	},
	blog: {
		description: m['work_content.blog_description'](),
		lightColor: '#c9a97b',
		darkColor: '#8c6a3d'
	},
	me: {
		description: m['work_content.me_description'](),
		lightColor: '#c97b9c',
		darkColor: '#8c3d5f'
	},
	fuzzyboard: {
		description: m['work_content.fuzzyboard_description'](),
		lightColor: '#c9c37b',
		darkColor: '#8c853d'
	}
};

export const WORK_PROJECTS: Record<string, WorkProject> = Object.fromEntries(
	works.map((project) => {
		const slug = project.title;
		const meta = WORK_META[slug] ?? {
			description: m['work_content.fallback_description']({ category: project.category, client: project.client }),
			lightColor: '#9ca3af',
			darkColor: '#4b5563'
		};
		return [
			slug,
			{
				slug,
				title: project.title,
				year: Number(project.year),
				role: project.category,
				url: project.href,
				description: meta.description,
				textureUrl: project.img,
				videoUrl: '',
				lightColor: meta.lightColor,
				darkColor: meta.darkColor
			}
		];
	})
);

import { error } from '@sveltejs/kit';
import { getAllPosts } from '$lib/pages/blog';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

export const entries: EntryGenerator = async () => {
	const posts = await getAllPosts();
	const tags = new Set<string>();
	for (const post of posts) {
		for (const tag of post.tags) tags.add(tag);
	}
	return [...tags].map((tag) => ({ tag }));
};

export const load: PageLoad = async ({ params }) => {
	const posts = await getAllPosts();
	const tag = params.tag;
	const matching = posts.filter((post) => post.tags.includes(tag));
	if (!matching.length) throw error(404, 'Category not found');
	return { tag, posts: matching };
};

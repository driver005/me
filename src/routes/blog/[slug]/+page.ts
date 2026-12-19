import { error } from '@sveltejs/kit';
import { getBlogPost } from '$lib/pages/blog';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = true;

export const entries: EntryGenerator = async () => {
	const { getAllPosts } = await import('$lib/pages/blog');
	const posts = await getAllPosts();
	return posts.map((post) => ({ slug: post.slug }));
};

export const load: PageLoad = async ({ params }) => {
	const result = await getBlogPost(params.slug);
	if (!result) throw error(404, 'Post not found');
	return {
		post: result.post,
		component: result.component
	};
};

import { getAllPosts } from '$lib/pages/blog';

export const prerender = true;

export async function load() {
	const posts = await getAllPosts();
	return { posts };
}

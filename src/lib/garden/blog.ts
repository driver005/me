import { getAllPosts } from '$lib/blog';

export interface BlogPost {
	id: string;
	title: string;
	link: string;
	excerpt: string;
	date: string;
	dateLabel: string;
	image?: string;
}

let cache: { at: number; posts: BlogPost[] } | null = null;
let inflight: Promise<BlogPost[]> | null = null;
const CACHE_MS = 5 * 60 * 1000;

function truncate(text: string, max = 140): string {
	if (text.length <= max) return text;
	return `${text.slice(0, max - 1).trimEnd()}…`;
}

/** Local, build-time compiled Markdown posts — no runtime WordPress/API request. */
export async function fetchBlogPosts(force = false): Promise<BlogPost[]> {
	if (!force && cache && Date.now() - cache.at < CACHE_MS) return cache.posts;
	if (inflight) return inflight;

	inflight = getAllPosts()
		.then((posts) => {
			const mapped = posts.map((post) => ({
				id: post.slug,
				title: post.title,
				link: `/blog/${post.slug}`,
				excerpt: truncate(post.description),
				date: post.date,
				dateLabel: post.dateLabel,
				image: post.cover
			}));
			cache = { at: Date.now(), posts: mapped };
			return mapped;
		})
		.finally(() => {
			inflight = null;
		});

	return inflight;
}

import type { Component } from 'svelte';

export interface BlogFrontmatter {
	title?: string;
	description?: string;
	date?: string;
	updated?: string;
	tags?: string[];
	cover?: string;
	draft?: boolean;
	slug?: string;
}

export interface BlogPostSummary {
	slug: string;
	title: string;
	description: string;
	date: string;
	dateLabel: string;
	tags: string[];
	cover?: string;
	draft: boolean;
}

export interface BlogPostModule {
	default: Component;
	metadata: BlogFrontmatter;
}

export interface LoadedBlogPost {
	post: BlogPostSummary;
	component: Component;
}

type ModuleLoader = () => Promise<BlogPostModule>;

const modules = import.meta.glob('/src/content/blog/*.md') as Record<string, ModuleLoader>;

function slugFromPath(path: string): string {
	const file = path.split('/').pop() ?? path;
	return file.replace(/\.md$/i, '');
}

function formatDate(value: string): string {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return value;
	return new Intl.DateTimeFormat('en', {
		month: 'short',
		day: 'numeric',
		year: 'numeric'
	}).format(date);
}

function normaliseTags(value: unknown): string[] {
	if (Array.isArray(value)) return value.map(String).filter(Boolean);
	if (typeof value === 'string') return value.split(',').map((tag) => tag.trim()).filter(Boolean);
	return [];
}

function makeSummary(path: string, metadata: BlogFrontmatter): BlogPostSummary {
	const date = metadata.date ? String(metadata.date) : '';
	return {
		slug: metadata.slug ? String(metadata.slug) : slugFromPath(path),
		title: metadata.title ? String(metadata.title) : 'Untitled note',
		description: metadata.description ? String(metadata.description) : '',
		date,
		dateLabel: date ? formatDate(date) : '',
		tags: normaliseTags(metadata.tags),
		cover: metadata.cover ? String(metadata.cover) : undefined,
		draft: metadata.draft === true
	};
}

const sortedByDate = (a: BlogPostSummary, b: BlogPostSummary): number =>
	new Date(b.date).getTime() - new Date(a.date).getTime();

export async function getAllPosts(options: { includeDrafts?: boolean } = {}): Promise<BlogPostSummary[]> {
	const includeDrafts = options.includeDrafts === true;
	const posts = await Promise.all(
		Object.entries(modules).map(async ([path, load]) => {
			const mod = await load();
			return makeSummary(path, mod.metadata ?? {});
		})
	);
	return posts.filter((post) => includeDrafts || !post.draft).sort(sortedByDate);
}

export async function getBlogPost(slug: string): Promise<LoadedBlogPost | null> {
	for (const [path, load] of Object.entries(modules)) {
		const fallbackSlug = slugFromPath(path);
		if (fallbackSlug !== slug && !path.endsWith(`/${slug}.md`)) continue;
		const mod = await load();
		const summary = makeSummary(path, mod.metadata ?? {});
		if (summary.slug !== slug) continue;
		if (summary.draft && !import.meta.env.DEV) return null;
		return { post: summary, component: mod.default };
	}
	return null;
}

/** Filename slugs for prerender entry generation. Drafts are filtered again on load/publication. */
export function getBlogSlugs(): string[] {
	return Object.keys(modules)
		.map((path) => slugFromPath(path))
		.sort();
}

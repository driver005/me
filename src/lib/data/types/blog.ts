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

export interface BlogPost {
	id: string;
	title: string;
	link: string;
	excerpt: string;
	date: string;
	dateLabel: string;
	image?: string;
}

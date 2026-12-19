export interface WorkItem {
	id: number;
	title: string;
	client: string;
	year: string;
	category: string;
	img: string;
	href: string;
}

export interface WorkProject {
	slug: string;
	title: string;
	year: number;
	role: string;
	url: string;
	description: string;
	textureUrl: string;
	videoUrl: string;
	lightColor: string;
	darkColor: string;
}


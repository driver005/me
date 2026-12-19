export interface InfoLink {
	label: string;
	href: string;
}

export interface InfoContent {
	paragraphs: string[];
	tools: string[];
	awards: string[];
	links: InfoLink[];
}

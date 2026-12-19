---
title: "Notes on zero-runtime Markdown"
description: "Compiling Markdown with mdsvex at build time, keeping the CMS in Git, and shipping only static HTML."
date: "2026-09-22"
tags: ["markdown", "sveltekit", "mdsvex"]
cover: "/garden-gallery/fuzzyboard.png"
draft: false
---

Markdown is the right source format for notes: readable in Git, portable, and easy to edit from a phone or a visual CMS.

## Build-time rendering

mdsvex compiles `.md` files into Svelte components during the build. Because every post is prerendered, visitors receive HTML and a small Svelte chunk — no Markdown parser and no CMS runtime.

```js
import { mdsvex } from 'mdsvex';

export default {
  extensions: ['.svelte', '.md'],
  preprocess: [vitePreprocess(), mdsvex({ extensions: ['.md'] })]
};
```

Editing stays outside the website: a Git-based CMS such as GitCMS commits changes directly to the repository, and the normal static build publishes them.

- content lives in `src/content/blog/*.md`
- media lives in `static/blog/`
- drafts are filtered out of production builds
- every post gets a plain `/blog/<slug>` URL

# Blog stack: Markdown + mdsvex + GitCMS

This site uses a static, zero-runtime Markdown blog.

## Content

- Posts live in `src/content/blog/*.md`.
- Uploaded images live in `static/blog/`.
- Frontmatter:

```yaml
---
title: "Post title"
description: "Short summary shown in lists and metadata"
date: "2026-12-10"
updated: "2026-12-18" # optional
tags: ["sveltekit", "canvas"]
cover: "/blog/cover.png" # optional / required by GitCMS schema
draft: false
---
```

## Render stack

- `mdsvex` compiles Markdown to Svelte components at build time.
- `/blog` and `/blog/[slug]` use `prerender = true`, so production receives static HTML.
- No Markdown parser, CMS runtime, or external blog API is loaded in the browser.
- Garden blog cards and work-detail related notes read the same local compiled registry.

## Editing with GitCMS

`.gitcms/` is initialized for this repository:

- collection: `Blog`
- folder: `src/content/blog/`
- media: `static/` repository storage
- frontmatter format: YAML

To connect:

1. Commit and push `.gitcms/` to GitHub.
2. Open the GitCMS dashboard link printed by `npx gitcms@latest init` (or connect the GitHub repo in GitCMS).
3. Edit the `Blog` collection visually; GitCMS commits Markdown changes back to GitHub.
4. Publish triggers the normal static build.

Useful commands:

```bash
npx gitcms@latest doctor
npm run dev
npm run build
```

## Legacy WordPress notes

The old garden/work-detail WordPress fetch from `blog.a42n.com` has been replaced by local static posts. External social links to the old blog remain in social-link data if you still want them.

> Note: Connecting the GitHub repository in GitCMS requires signing in to GitCMS and installing its GitHub app. The repository config is already generated; no CMS account login is stored in this repo.

## Diagrams, quizzes and mini games in Markdown

Posts are compiled with mdsvex, so Svelte components and SVG diagrams work inside `.md` files.

### Mermaid diagrams

Use a `mermaid` code fence:

````md
```mermaid
flowchart LR
  A[Markdown] --> B[mdsvex] --> C[Svelte]
```
````

Or render directly with the component:

```md
<script>
  import Mermaid from '$lib/components/Mermaid.svelte';
</script>

<Mermaid chart={`sequenceDiagram
  User->>Blog: open note
`} />
```

### Interactive blocks

Import components inside the note's `<script>` block and use them as tags:

```md
<script>
  import Quiz from '$lib/components/Quiz.svelte';
  import MemoryGame from '$lib/components/MemoryGame.svelte';
  import SnakeGame from '$lib/components/SnakeGame.svelte';

  const questions = [
    { question: 'Pick one', options: ['A', 'B'], answer: 0, explanation: 'Because.' }
  ];
</script>

<Quiz {questions} />
<MemoryGame />
<SnakeGame />
```

All three are self-contained, theme-aware (light/dark), keyboard-friendly and touch controls are included for Snake.

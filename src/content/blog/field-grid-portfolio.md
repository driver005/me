---
title: "Building the field-grid portfolio"
description: "How the plus/minus field system became the visual language for the works index, marks, and test pages."
date: "2026-12-10"
updated: "2026-12-18"
tags: ["sveltekit", "canvas", "design"]
cover: "/garden-gallery/home.png"
draft: false
---

The field grid started as a simple constraint: every piece of the new portfolio should be built from the same 24px plus and minus cells.

## One grid, many surfaces

- The **works index** draws work names and numbers as plus fields.
- **Marks** lets visitors paint a small signature into an endless plus/minus world.
- **Page transitions** paint all fields to plus, then erase them to minus while keeping the next page's active cells alive.

```ts
const cell = 24;
const live = '#ff3b30';
const ink = '#050508';
```

Keeping the cell size and drawing logic shared means a transition can hand off directly into the next page without a visual jump.

> Constraints are useful when they force every new page to belong to the same world.

The same cells show up again in the portrait grid, the placeholder name field, and the skill network that was later removed to make room for this blog.

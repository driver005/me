---
title: "A tiny snake that finds its own apple"
description: "Pathfinding on a plus-field grid with breadth-first search, and why the snake stays on the background canvas."
date: "2026-11-28"
tags: ["typescript", "algorithms", "canvas"]
cover: "/garden-gallery/teclab.png"
draft: false
---

The works page has a small green snake that crosses the field to reach an apple. It is not scripted along a fixed route: every frame it plans a new shortest path with breadth-first search.

## How the route is planned

1. Treat every grid cell as walkable unless the snake's own tail is already there.
2. Run BFS from the head to the apple.
3. Move one cell along the remembered route every 130ms.

```ts
const path = findOptimalPath(head, apple, body, cols, rows);
```

The snake lives on the fixed background field canvas while the work list scrolls above it. Scroll offsets snap to grid rows so the snake stays anchored to the same field coordinates instead of sliding between cells.

The result is a small ambient animation that is deterministic enough to debug and light enough to leave running in the background.

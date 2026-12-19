---
title: "Marks: persistent signatures in SQLite"
description: "Putting an infinite plus/minus field on the web and saving every visitor mark in a tiny SQLite database."
date: "2026-10-15"
tags: ["sveltekit", "sqlite", "canvas"]
cover: "/garden-gallery/blog.png"
draft: false
---

The `/marks` page is an endless field where visitors can paint a 16×16 signature. It lives in an unbounded world coordinate system, backed by SQLite through Node's built-in `node:sqlite`.

## What is stored

- the visitor's name and optional note
- the 16×16 boolean signature grid
- world coordinates so the mark stays where it was placed
- a created timestamp

```ts
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('data/marks.sqlite');
```

Validation runs on the server: names and notes pass a profanity and hate-symbol filter, emails are required and validated, and blocked submissions are written to a separate audit table.

Because the canvas only sends compact cell indexes, the whole signature is a few hundred bytes of JSON and the page can load the field viewport cheaply.

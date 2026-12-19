---
title: "Diagrams, quizzes and mini games in Markdown"
description: "Mermaid UML and flow diagrams, interactive quizzes, memory and snake games written directly inside a Markdown note."
date: "2026-12-19"
tags: ["markdown", "mermaid", "games"]
draft: false
---

Markdown notes here compile with `mdsvex`, so a note can mix normal prose with Mermaid diagrams, quizzes and small Svelte games.

## Flow diagram with a fenced block

Add a `mermaid` code fence and it renders as an SVG diagram on the 24px grid.

```mermaid
flowchart LR
  A[Markdown note] --> B[mdsvex]
  B --> C[Svelte component]
  C --> D[Interactive page]
```

## UML sequence diagram

```mermaid
sequenceDiagram
  participant Reader
  participant Article
  participant Quiz
  Reader->>Article: scroll to quiz
  Article->>Quiz: mount component
  Quiz-->>Reader: ask question
  Reader->>Quiz: choose answer
  Quiz-->>Reader: score and explanation
```

## Quiz

<script>
  import Quiz from '$lib/pages/blog/Quiz.svelte';
  import MemoryGame from '$lib/pages/blog/MemoryGame.svelte';
  import SnakeGame from '$lib/pages/blog/SnakeGame.svelte';

  const questions = [
    {
      question: 'Which compiler turns these Markdown notes into Svelte components?',
      options: ['Jekyll', 'mdsvex', 'Hugo'],
      answer: 1,
      explanation: 'mdsvex compiles .md files at build time so interactive Svelte components can live inside them.'
    },
    {
      question: 'What grid size is shared by the whole site?',
      options: ['12px', '24px', '48px'],
      answer: 1,
      explanation: 'Every field cell, corner, frame and layout step uses 24px.'
    }
  ];
</script>

<Quiz {questions} />

## Memory mini game

<MemoryGame />

## Snake mini game

<SnakeGame />

<script lang="ts">
	import { GRID_SIZE } from '$lib/design/grid';
	import Button from '$lib/components/Button.svelte';
	import Corners from '$lib/components/Corners.svelte';
	import Heading from '$lib/components/Heading.svelte';
	import Text from '$lib/components/Text.svelte';
	import type { QuizQuestion } from '$lib/types';

	export type { QuizQuestion } from '$lib/types';

	let {
		questions = [],
		title = 'Quiz'
	}: {
		questions?: QuizQuestion[];
		title?: string;
	} = $props();

	let index = $state(0);
	let selected = $state<number | null>(null);
	let answered = $state(false);
	let score = $state(0);
	let done = $state(false);
	let results = $state<boolean[]>([]);

	const current = $derived(questions[index]);
	const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
	const correct = $derived(answered && selected === current?.answer);

	function choose(option: number): void {
		if (answered || !current) return;
		selected = option;
		answered = true;
		const isCorrect = option === current.answer;
		if (isCorrect) score += 1;
		results = [...results, isCorrect];
	}

	function next(): void {
		if (index + 1 >= questions.length) {
			done = true;
			return;
		}
		index += 1;
		selected = null;
		answered = false;
	}

	function reset(): void {
		index = 0;
		selected = null;
		answered = false;
		score = 0;
		done = false;
		results = [];
	}
</script>

<section class="ui-quiz" style={`--grid:${GRID_SIZE}px`} aria-label={title}>
	<Corners size={GRID_SIZE} />
	<div class="ui-quiz__head">
		<Text variant="meta" tone="red">{title}</Text>
		{#if !done && questions.length}
			<Text variant="meta" tone="muted">
				{String(index + 1).padStart(2, '0')} / {String(questions.length).padStart(2, '0')}
			</Text>
		{/if}
	</div>

	{#if !questions.length}
		<Text variant="caption" tone="muted">No questions yet.</Text>
	{:else if done}
		<div class="ui-quiz__result" role="status">
			<Heading level={3} size="section">{score} / {questions.length}</Heading>
			<Text variant="body" tone="muted">
				{score === questions.length ? 'All correct.' : score > 0 ? 'Nice — try the missed ones.' : 'Try again.'}
			</Text>
			<Button label="Retry" variant="outline" onclick={reset} />
		</div>
	{:else if current}
		<div class="ui-quiz__question">
			<Heading level={3} size="section">{current.question}</Heading>
		</div>
		<div class="ui-quiz__options" role="group" aria-label="Answers">
			{#each current.options as option, optionIndex (optionIndex)}
				{@const state = !answered ? 'idle' : optionIndex === current.answer ? 'correct' : optionIndex === selected ? 'wrong' : 'idle'}
				<button
					type="button"
					class="ui-quiz__option is-{state}"
					class:is-selected={selected === optionIndex}
					disabled={answered}
					onclick={() => choose(optionIndex)}
				>
					<span class="ui-quiz__key">{letters[optionIndex] ?? optionIndex + 1}</span>
					<span class="ui-quiz__label">{option}</span>
				</button>
			{/each}
		</div>
		{#if answered}
			<div class="ui-quiz__feedback" role="status" aria-live="polite">
				<Text variant="meta" tone={correct ? 'ok' : 'red'}>{correct ? 'Correct' : 'Not quite'}</Text>
				{#if current.explanation}
					<Text variant="body" tone="muted">{current.explanation}</Text>
				{/if}
			</div>
		{/if}
		<div class="ui-quiz__actions">
			{#if answered}
				<Button
					label={index + 1 >= questions.length ? 'See score' : 'Next'}
					variant="solid"
					onclick={next}
				/>
			{:else}
				<Text variant="caption" tone="muted">Choose an answer.</Text>
			{/if}
		</div>
	{/if}
</section>

<style>
	.ui-quiz {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--grid);
		width: 100%;
		margin: calc(var(--grid) * 2) 0;
		padding: var(--grid);
		box-sizing: border-box;
		background: var(--site-surface, #08080c);
	}

	.ui-quiz__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0 18px;
		min-height: var(--grid);
	}

	.ui-quiz__question :global(.ui-heading) {
		font-size: 26px;
		line-height: calc(var(--grid) * 2);
	}

	.ui-quiz__options {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.ui-quiz__option {
		display: grid;
		grid-template-columns: var(--grid) minmax(0, 1fr);
		align-items: center;
		gap: 12px;
		width: 100%;
		min-height: calc(var(--grid) * 2);
		padding: 0;
		border: 1px solid color-mix(in srgb, var(--site-text, #f7f5ee) 18%, transparent);
		border-radius: 0;
		background: var(--site-bg, #050508);
		color: var(--site-text, #f7f5ee);
		font-family: 'JetBrains Mono', ui-monospace, monospace;
		font-size: 12px;
		line-height: var(--grid);
		text-align: left;
		cursor: pointer;
		transition:
			background-color 90ms linear,
			color 90ms linear,
			border-color 90ms linear;
	}

	.ui-quiz__option:hover:not(:disabled),
	.ui-quiz__option:focus-visible {
		border-color: var(--site-live, #ff3b30);
		outline: none;
	}

	.ui-quiz__option:focus-visible {
		outline: 1px dotted var(--site-live, #ff3b30);
		outline-offset: 3px;
	}

	.ui-quiz__key {
		display: flex;
		align-items: center;
		justify-content: center;
		width: var(--grid);
		height: var(--grid);
		background: var(--site-live, #ff3b30);
		color: var(--site-ink, #050508);
		font-size: 10px;
		font-weight: 700;
	}

	.ui-quiz__label {
		display: block;
		padding: 12px 12px 12px 0;
	}

	.ui-quiz__option.is-correct {
		border-color: #2f9e63;
		background: color-mix(in srgb, #2f9e63 16%, var(--site-bg, #050508));
	}

	.ui-quiz__option.is-wrong {
		border-color: var(--site-live, #ff3b30);
		background: color-mix(in srgb, var(--site-live, #ff3b30) 14%, var(--site-bg, #050508));
	}

	.ui-quiz__option:disabled {
		cursor: default;
	}

	.ui-quiz__feedback {
		display: flex;
		flex-direction: column;
		gap: 0;
	}

	.ui-quiz__actions,
	.ui-quiz__result {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--grid);
	}
</style>

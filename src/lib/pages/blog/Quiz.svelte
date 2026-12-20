<script lang="ts">
	import { GRID_SIZE } from '$lib/design/grid';
	import Button from '$lib/components/Button.svelte';
	import FieldFrame from '$lib/components/FieldFrame.svelte';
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

<div class="ui-quiz-frame" style={`--grid:${GRID_SIZE}px`}>
	<FieldFrame>
		<section class="ui-quiz" aria-label={title}>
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
				{@const key = letters[optionIndex] ?? String(optionIndex + 1)}
				<span class="ui-quiz__option is-{state}">
					<Button
						label={option}
						lead={key}
						trail={key}
						variant="outline"
						disabled={answered}
						onclick={() => choose(optionIndex)}
					/>
				</span>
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
	</FieldFrame>
</div>

<style>
	.ui-quiz-frame {
		width: 100%;
		margin: calc(var(--grid) * 2) 0;
	}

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
		margin: 0;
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
		overflow-wrap: anywhere;
	}

	.ui-quiz__options {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
	}

	.ui-quiz__option {
		display: block;
	}

	.ui-quiz__option.is-correct :global(.field-button__chars) {
		opacity: 1;
	}

	.ui-quiz__option.is-correct :global(.field-button__char) {
		color: #2f9e63;
	}

	.ui-quiz__option.is-correct :global(.field-button__mark) {
		background: #2f9e63;
	}

	.ui-quiz__option.is-wrong :global(.field-button__chars) {
		opacity: 1;
	}

	.ui-quiz__option.is-wrong :global(.field-button__char) {
		color: var(--site-live, #ff3b30);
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

	@media (max-width: 760px) {
		.ui-quiz {
			padding: var(--grid) 0;
		}

		.ui-quiz__question :global(.ui-heading) {
			font-size: 18px;
			line-height: var(--grid);
		}
	}
</style>

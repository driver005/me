<script lang="ts">
	import { onMount } from 'svelte';
	import MarkDrawGrid from '$lib/marks/MarkDrawGrid.svelte';
	import MarksField from '$lib/marks/MarksField.svelte';
	import Button from '$lib/components/Button.svelte';
	import Chip from '$lib/components/Chip.svelte';
	import Input from '$lib/components/Input.svelte';
	import Link from '$lib/components/Link.svelte';
	import Status from '$lib/components/Status.svelte';
	import Text from '$lib/components/Text.svelte';
	import Textarea from '$lib/components/Textarea.svelte';
	import Toast from '$lib/components/Toast.svelte';
	import { MARK_MAX_ACTIVE, type PublicMark } from '$lib/marks/types';
import { normalizeEmail, isValidEmail } from '$lib/marks/validation';
	import { m } from '$lib/paraglide/messages';

	const BLUE = '#2f5bff';
	const RED = '#ff3b30';
	const DARK_BG = '#050508';
	const LIGHT_BG = '#f7f5ee';

	const contactEmail = m.email();

	let isLight = $state(false);
	let swapped = $state(false);
	let marks = $state<PublicMark[]>([]);
	let marksLoading = $state(true);
	let marksError = $state('');
	let name = $state('');
	let email = $state('');
	let emailError = $state('');
	let note = $state('');
	let website = $state('');
	let cells = $state<number[]>([]);
	let submitting = $state(false);
	let status = $state<'idle' | 'error'>('idle');
	let message = $state('');
	let newMarkId = $state<number | null>(null);
	let composerOpen = $state(true);
	let toast = $state('');
	let toastTimer: ReturnType<typeof setTimeout> | null = null;

	const palette = $derived.by(() => {
		const dark = !isLight;
		const live = dark !== swapped ? RED : BLUE;
		// All minus marks use the same active color as the plus fields.
		const grid = live;
		return {
			live,
			grid,
			ink: isLight ? LIGHT_BG : DARK_BG,
			text: isLight ? '#050508' : '#f7f5ee'
		};
	});

	function applyTheme(light: boolean, persist = true): void {
		isLight = light;
		if (persist) localStorage.setItem('life-theme', light ? 'light' : 'dark');
	}

	function toggleTheme(): void {
		applyTheme(!isLight);
	}

	function swapColors(): void {
		swapped = !swapped;
	}

	function showToast(text: string): void {
		toast = text;
		if (toastTimer) clearTimeout(toastTimer);
		toastTimer = setTimeout(() => {
			toast = '';
			toastTimer = null;
		}, 9000);
	}

	async function loadMarks(): Promise<void> {
		try {
			const response = await fetch('/api/marks', { cache: 'no-store' });
			if (!response.ok) throw new Error('load failed');
			const data = (await response.json()) as { marks: PublicMark[] };
			marks = Array.isArray(data.marks) ? data.marks : [];
			marksError = '';
			if (marks.length > 0) composerOpen = false;
		} catch {
			marksError = 'The field could not load signatures. Retry.';
		} finally {
			marksLoading = false;
		}
	}

	function focusEmail(): void {
		requestAnimationFrame(() => document.getElementById('mark-email')?.focus());
	}

	async function submitMark(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		if (submitting) return;
		status = 'idle';
		message = '';

		if (!name.trim()) {
			status = 'error';
			message = 'Add a name or pseudonym for your mark.';
			return;
		}
		if (!email.trim()) {
			emailError = 'Email is required so the studio can notify you and report abuse.';
			status = 'error';
			message = 'Add a valid email address before posting.';
			focusEmail();
			return;
		}
		if (!isValidEmail(email)) {
			emailError = 'Enter a valid email address, for example name@domain.com.';
			status = 'error';
			message = 'Check your email address before posting.';
			focusEmail();
			return;
		}
		if (!cells.length) {
			status = 'error';
			message = 'Draw at least one plus cell on the small grid first.';
			return;
		}
		if (cells.length > MARK_MAX_ACTIVE) {
			status = 'error';
			message = `Keep the mark to ${MARK_MAX_ACTIVE} cells or fewer.`;
			return;
		}

		submitting = true;
		try {
			const response = await fetch('/api/marks', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					name: name.trim(),
					email: normalizeEmail(email),
					note: note.trim(),
					cells,
					website
				})
			});
			const data = (await response.json().catch(() => ({}))) as {
				mark?: PublicMark;
				error?: string;
			};
			if (!response.ok || !data.mark) {
				status = 'error';
				message = data.error ?? 'That mark could not be saved. Try again.';
				return;
			}
			marks = [...marks, data.mark];
			newMarkId = data.mark.id;
			cells = [];
			note = '';
			composerOpen = false;
			showToast(`Mark #${data.mark.id} saved forever directly on the field.`);
		} catch {
			status = 'error';
			message = 'Network error while saving your mark. Try again.';
		} finally {
			submitting = false;
		}
	}

	function onKeydown(event: KeyboardEvent): void {
		if (event.key === 'Escape' && composerOpen) {
			event.preventDefault();
			composerOpen = false;
		}
	}

	onMount(() => {
		const storedTheme = localStorage.getItem('life-theme');
		const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
		if (storedTheme === 'light' || storedTheme === 'dark') {
			isLight = storedTheme === 'light';
		} else {
			isLight = !systemDark.matches;
		}
		void loadMarks();
		window.addEventListener('keydown', onKeydown);
		return () => {
			window.removeEventListener('keydown', onKeydown);
			if (toastTimer) clearTimeout(toastTimer);
		};
	});
</script>

<svelte:head>
	<title>Marks — The forever field — Adrián Fernández</title>
	<meta
		name="description"
		content="Leave a tiny plus-field signature forever and wander an endless plus/minus field full of visitor names."
	/>
</svelte:head>

<div
	class="marks-page"
	class:is-light={isLight}
	style={`--live:${palette.live};--grid:${palette.grid};--ink:${palette.ink};--text:${palette.text};`}
>
	<h1 class="sr-only">Marks — leave your mark forever on an infinite field</h1>

	<MarksField
		marks={marks}
		focusId={newMarkId}
		live={palette.live}
		grid={palette.grid}
		ink={palette.ink}
		text={palette.text}
	/>

	<header class="marks-top">
		<Chip href="/">Home</Chip>
		<Text variant="meta" tone="muted">
			(Marks — forever field · {String(marks.length).padStart(2, '0')} signatures)
		</Text>
		<div class="marks-top-right">
			<Chip onclick={toggleTheme}>{isLight ? 'White' : 'Dark'}</Chip>
			<Chip onclick={swapColors}>Swap colors</Chip>
			<Chip onclick={() => (composerOpen = !composerOpen)} active={composerOpen}>
				{composerOpen ? 'Close' : 'Leave mark +'}
			</Chip>
		</div>
	</header>

	{#if marksLoading}
		<div class="field-loading"><Status kind="idle" text="Loading signatures…" /></div>
	{:else if marksError}
		<div class="field-error">
			<Status kind="error" text={marksError} />
			<Button size="sm" variant="ghost" label="Retry" onclick={() => void loadMarks()} />
		</div>
	{/if}

	{#if composerOpen}
		<aside class="composer" aria-label="Leave your mark forever">
			<div class="composer-head">
				<Text variant="meta" tone="red">(Leave your mark · forever)</Text>
				<Button size="sm" variant="ghost" label="Close" onclick={() => (composerOpen = false)} />
			</div>
			<Text tag="p" variant="body" tone="muted">
				Paint a small plus-field signature. It becomes part of the endless background grid with your
				name above in huge outlined letters.
			</Text>
			<p class="composer-rules" role="note">
				<strong>(Zero tolerance)</strong> No banned words, hate speech, Nazi symbols or swastika marks.
				Every blocked attempt is logged with IP address. If you leave a Nazi mark, it will be reported
				to the police (§ 86a StGB).
			</p>

			<div class="draw-block">
				<div class="draw-meta">
					<span>16 × 16 field</span>
					<span>{cells.length} / {MARK_MAX_ACTIVE} cells</span>
				</div>
				<MarkDrawGrid
					live={palette.live}
					grid={palette.grid}
					ink={palette.ink}
					text={palette.text}
					value={cells}
					onchange={(next) => (cells = next)}
					disabled={submitting}
				/>
				<div class="draw-foot">
					<Text variant="meta" tone="muted">Drag to paint · drag active cells to erase</Text>
					<Button
						size="sm"
						variant="ghost"
						label="Clear"
						onclick={() => (cells = [])}
						disabled={!cells.length || submitting}
					/>
				</div>
			</div>

			<form class="marks-form" onsubmit={submitMark} novalidate>
				<Input
					label="Name or pseudonym"
					name="name"
					maxlength={40}
					autocomplete="name"
					placeholder="Ada Lovelace"
					bind:value={name}
					disabled={submitting}
					required
				/>
				<Input
					id="mark-email"
					label="Email — required · private, never shown"
					type="email"
					name="email"
					maxlength={120}
					autocomplete="email"
					placeholder="you@example.com"
					bind:value={email}
					disabled={submitting}
					error={emailError}
					aria-invalid={emailError ? 'true' : undefined}
					oninput={() => {
						if (emailError) emailError = '';
					}}
					onblur={() => {
						if (email.trim() && !isValidEmail(email)) {
							emailError = 'Enter a valid email address, for example name@domain.com.';
						} else if (emailError && isValidEmail(email)) {
							emailError = '';
						}
					}}
					required
				/>
				<Textarea
					label={`Note — optional · ${note.length}/180`}
					name="note"
					rows={2}
					maxlength={180}
					placeholder="A tiny message on the field…"
					bind:value={note}
					disabled={submitting}
				/>

				<label class="honeypot" aria-hidden="true">
					<span>Website</span>
					<input type="text" name="website" tabindex="-1" autocomplete="off" bind:value={website} />
				</label>

				{#if status === 'error'}
					<Status kind="error" text={message} />
				{/if}

				<Button
					label={submitting ? 'Saving mark…' : 'Leave mark forever'}
					variant="solid"
					type="submit"
					disabled={submitting}
				/>
				<Text tag="p" variant="meta" tone="muted">
					A valid email is required, stays private with the mark and sends one notice to
					<Link href={`mailto:${contactEmail}`}>{contactEmail}</Link>.
				</Text>
			</form>
		</aside>
	{/if}

	{#if toast}
		<div class="marks-toast">
			<Toast kind="ok" text={toast} ondismiss={() => (toast = '')} />
		</div>
	{/if}
</div>

<style>
	:global(html),
	:global(body) {
		margin: 0;
		height: 100%;
		overflow: hidden;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.marks-page {
		position: fixed;
		inset: 0;
		overflow: hidden;
		background: var(--ink);
		color: var(--text);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		-webkit-font-smoothing: antialiased;
	}

	:global(.marks-page a) {
		color: inherit;
	}

	.marks-top {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 50;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: max(14px, env(safe-area-inset-top)) 18px 18px;
		background: linear-gradient(
			180deg,
			color-mix(in srgb, var(--ink) 88%, transparent) 0%,
			color-mix(in srgb, var(--ink) 55%, transparent) 62%,
			transparent 100%
		);
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.1em;
		line-height: 1.2;
		text-transform: uppercase;
		pointer-events: none;
	}

	.marks-top > * {
		pointer-events: auto;
	}

	.marks-top-right {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.marks-tag {
		padding: 5px 10px;
		background: color-mix(in srgb, var(--ink) 78%, transparent);
		color: var(--text);
		text-align: center;
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
	}

	.marks-chip {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 34px;
		padding: 7px 11px;
		border: 1px solid color-mix(in srgb, var(--live) 65%, transparent);
		border-radius: 0;
		background: color-mix(in srgb, var(--ink) 76%, transparent);
		color: var(--live);
		font: inherit;
		letter-spacing: inherit;
		text-transform: inherit;
		text-decoration: none;
		cursor: pointer;
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
		transition:
			background-color 160ms ease,
			color 160ms ease,
			border-color 160ms ease;
	}

	.marks-chip.is-primary {
		background: var(--live);
		color: var(--ink);
	}

	.marks-chip:hover,
	.marks-chip:focus-visible {
		background: var(--live);
		border-color: var(--live);
		color: var(--ink);
		outline: none;
	}

	.marks-pair {
		display: inline-flex;
		gap: 3px;
	}

	.marks-pair i {
		display: block;
		width: 7px;
		height: 7px;
		border: 1px solid currentColor;
	}

	.marks-pair i:first-child {
		background: var(--live);
	}

	.marks-pair i:last-child {
		background: var(--grid);
	}

	.field-loading,
	.field-error {
		position: fixed;
		left: 50%;
		top: 50%;
		transform: translate(-50%, -50%);
		z-index: 10;
		padding: 10px 14px;
		border: 1px solid var(--live);
		background: color-mix(in srgb, var(--ink) 86%, transparent);
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--live);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
	}

	.field-error {
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.field-error button {
		padding: 4px 8px;
		border: 1px solid var(--live);
		border-radius: 0;
		background: var(--live);
		color: var(--ink);
		font: inherit;
		font-size: 9px;
		text-transform: uppercase;
		cursor: pointer;
	}

	.composer {
		position: fixed;
		left: 18px;
		top: 82px;
		z-index: 45;
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: min(372px, calc(100vw - 36px));
		max-height: calc(100svh - 100px);
		padding: 15px;
		box-sizing: border-box;
		overflow-y: auto;
		border: 1px solid var(--live);
		background: color-mix(in srgb, var(--ink) 94%, transparent);
		color: var(--text);
		backdrop-filter: blur(14px);
		-webkit-backdrop-filter: blur(14px);
		overscroll-behavior: contain;
	}

	.composer-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		font-size: 9px;
		font-weight: 600;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--live);
	}

	.composer-close {
		width: 26px;
		height: 26px;
		padding: 0;
		border: 1px solid color-mix(in srgb, var(--live) 55%, transparent);
		border-radius: 0;
		background: transparent;
		color: var(--live);
		font: inherit;
		font-size: 15px;
		line-height: 1;
		cursor: pointer;
	}

	.composer-close:hover,
	.composer-close:focus-visible {
		background: var(--live);
		color: var(--ink);
		outline: none;
	}

	.composer-copy {
		margin: 0;
		font-size: 10px;
		line-height: 1.55;
		color: color-mix(in srgb, var(--text) 72%, transparent);
	}

	.composer-rules {
		margin: 0;
		padding: 9px 10px;
		border: 1px solid color-mix(in srgb, var(--live) 65%, transparent);
		background: color-mix(in srgb, var(--live) 10%, transparent);
		font-size: 8.5px;
		line-height: 1.55;
		color: var(--text);
	}

	.composer-rules strong {
		color: var(--live);
		font-weight: 700;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.draw-block {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 10px;
		border: 1px solid color-mix(in srgb, var(--live) 46%, transparent);
	}

	.draw-meta,
	.draw-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		font-size: 8px;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--grid);
	}

	.draw-foot {
		font-size: 8px;
		color: color-mix(in srgb, var(--text) 56%, transparent);
		text-transform: none;
		letter-spacing: 0.02em;
	}

	.draw-block :global(.mark-grid) {
		width: 224px;
		max-width: 100%;
		margin: 0 auto;
		border: 1px solid color-mix(in srgb, var(--live) 72%, transparent);
	}

	.ghost-btn {
		flex: none;
		min-height: 26px;
		padding: 4px 8px;
		border: 1px solid color-mix(in srgb, var(--live) 55%, transparent);
		border-radius: 0;
		background: transparent;
		color: var(--live);
		font: inherit;
		font-size: 8px;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
	}

	.ghost-btn:hover:not(:disabled),
	.ghost-btn:focus-visible {
		background: var(--live);
		color: var(--ink);
		outline: none;
	}

	.ghost-btn:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	.marks-form {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.marks-form label {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 8px;
		font-weight: 600;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--grid);
	}

	.marks-form input,
	.marks-form textarea {
		width: 100%;
		box-sizing: border-box;
		padding: 9px 10px;
		border: 1px solid color-mix(in srgb, var(--live) 42%, transparent);
		border-radius: 0;
		background: color-mix(in srgb, var(--ink) 68%, transparent);
		color: var(--text);
		font: inherit;
		font-size: 11px;
		letter-spacing: 0.01em;
		text-transform: none;
		resize: vertical;
		transition: border-color 160ms ease;
	}

	.marks-form input::placeholder,
	.marks-form textarea::placeholder {
		color: color-mix(in srgb, var(--text) 34%, transparent);
	}

	.marks-form input:focus,
	.marks-form textarea:focus {
		border-color: var(--live);
		outline: none;
	}

	.marks-form input:disabled,
	.marks-form textarea:disabled {
		opacity: 0.6;
	}

	.marks-form label.has-error {
		color: var(--live);
	}

	.marks-form input[aria-invalid='true'] {
		border-color: var(--live);
		box-shadow: inset 0 0 0 1px var(--live);
	}

	.field-error {
		font-style: normal;
		font-size: 8.5px;
		font-weight: 600;
		letter-spacing: 0.02em;
		line-height: 1.45;
		text-transform: none;
		color: var(--live);
	}

	.honeypot {
		position: absolute !important;
		left: -10000px !important;
		width: 1px !important;
		height: 1px !important;
		overflow: hidden !important;
	}

	.form-status {
		margin: 0;
		padding: 9px 10px;
		border: 1px solid var(--live);
		font-size: 9.5px;
		line-height: 1.5;
		letter-spacing: 0.02em;
		text-transform: none;
		color: var(--live);
	}

	.submit-btn {
		display: inline-flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		width: 100%;
		min-height: 42px;
		padding: 8px 12px;
		border: 1px solid var(--live);
		border-radius: 0;
		background: var(--live);
		color: var(--ink);
		font: inherit;
		font-size: 9.5px;
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		cursor: pointer;
		transition:
			background-color 160ms ease,
			color 160ms ease;
	}

	.submit-btn:hover:not(:disabled),
	.submit-btn:focus-visible {
		background: transparent;
		color: var(--live);
		outline: none;
	}

	.submit-btn:disabled {
		opacity: 0.6;
		cursor: wait;
	}

	.privacy-note {
		margin: 0;
		font-size: 8px;
		line-height: 1.5;
		color: color-mix(in srgb, var(--text) 52%, transparent);
	}

	.privacy-note a {
		color: var(--live);
		text-underline-offset: 3px;
	}

	.marks-toast {
		position: fixed;
		left: 50%;
		top: 78px;
		transform: translateX(-50%);
		z-index: 60;
		display: flex;
		align-items: center;
		gap: 12px;
		max-width: calc(100vw - 24px);
		padding: 10px 12px;
		border: 1px solid var(--live);
		background: var(--live);
		color: var(--ink);
		font-size: 9.5px;
		font-weight: 700;
		letter-spacing: 0.08em;
		line-height: 1.4;
		text-transform: uppercase;
	}

	.marks-toast button {
		flex: none;
		width: 20px;
		height: 20px;
		padding: 0;
		border: 1px solid currentColor;
		border-radius: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: 1;
		cursor: pointer;
	}

	@media (max-width: 860px) {
		.marks-top {
			padding: max(10px, env(safe-area-inset-top)) 10px 14px;
			font-size: 8.5px;
		}

		.marks-tag {
			display: none;
		}

		.marks-top-right {
			gap: 4px;
		}

		.marks-chip {
			gap: 5px;
			min-height: 32px;
			padding: 6px 8px;
		}

		.composer {
			left: 8px;
			right: 8px;
			top: auto;
			bottom: max(8px, env(safe-area-inset-bottom));
			width: auto;
			max-height: 78svh;
			padding: 12px;
		}

		.draw-block :global(.mark-grid) {
			width: 196px;
		}

		.marks-toast {
			top: 62px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.marks-chip,
		.ghost-btn,
		.submit-btn,
		.marks-form input,
		.marks-form textarea {
			transition: none;
		}
	}
</style>

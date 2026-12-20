<script lang="ts">
	import { onMount, tick } from 'svelte';
	import 'easymde/dist/easymde.min.css';
	import '@fortawesome/fontawesome-free/css/all.min.css';
	import { GRID_SIZE } from '$lib/design/grid';
	import Button from '$lib/components/Button.svelte';
	import Checkbox from '$lib/components/Checkbox.svelte';
	import Cover from '$lib/components/Cover.svelte';
	import GridBackdrop from '$lib/components/GridBackdrop.svelte';
	import FileInput from '$lib/components/FileInput.svelte';
	import Link from '$lib/components/Link.svelte';
	import ListRow from '$lib/components/ListRow.svelte';
	import PageBar from '$lib/components/PageBar.svelte';
	import Status from '$lib/components/Status.svelte';
	import Corners from '$lib/components/Corners.svelte';
	import Input from '$lib/components/Input.svelte';
	import Text from '$lib/components/Text.svelte';
	import WriteGateLayout from '$lib/pages/write/WriteGateLayout.svelte';

	type RepoFile = { name: string; path: string; sha: string };
	type Status = { kind: 'idle' | 'ok' | 'error'; text: string };
	type MarkdownEditorInstance = {
		value(): string;
		value(value: string): void;
		toTextArea(): void;
		codemirror: {
			on(event: string, handler: () => void): void;
		};
	};

	const API = 'https://api.github.com';

	import { WRITE_VIDEOS } from '$lib/pages/write/data';

	const videos = WRITE_VIDEOS;

	let token = $state('');
	let remember = $state(false);
	let repo = $state('driver005/me');
	let branch = $state('main');
	let posts = $state<RepoFile[]>([]);
	let loadingList = $state(false);
	let busy = $state(false);
	let status = $state<Status>({ kind: 'idle', text: '' });
	let authed = $state(false);

	let mode = $state<'new' | 'edit'>('new');
	let slug = $state('');
	let title = $state('');
	let description = $state('');
	let date = $state(new Date().toISOString().slice(0, 10));
	let tags = $state('');
	let cover = $state('');
	let draft = $state(false);
	let body = $state('');
	let sha = $state('');
	let existingUpdated = $state('');
	let uploadBusy = $state(false);

	let editorTextarea: HTMLTextAreaElement | undefined = $state();
	let editorReady = $state(false);
	let editor: MarkdownEditorInstance | null = null;
	let pendingMarkdown: string | null = null;

	function headers(): Record<string, string> {
		return {
			Authorization: `Bearer ${token.trim()}`,
			Accept: 'application/vnd.github+json',
			'X-GitHub-Api-Version': '2022-11-28'
		};
	}

	function setStatus(kind: Status['kind'], text: string): void {
		status = { kind, text };
	}

	function slugify(value: string): string {
		return value
			.toLowerCase()
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '')
			.slice(0, 80);
	}

	function b64Decode(value: string): string {
		const binary = atob(value.replace(/\s/g, ''));
		const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
		return new TextDecoder().decode(bytes);
	}

	function b64Encode(value: string): string {
		const bytes = new TextEncoder().encode(value);
		let binary = '';
		const chunk = 0x8000;
		for (let i = 0; i < bytes.length; i += chunk) {
			binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
		}
		return btoa(binary);
	}

	function parseFile(raw: string): { meta: Record<string, string>; body: string } {
		const normalised = raw.replace(/\r\n/g, '\n');
		if (!normalised.startsWith('---\n')) return { meta: {}, body: normalised };
		const end = normalised.indexOf('\n---', 4);
		if (end === -1) return { meta: {}, body: normalised };
		const front = normalised.slice(4, end);
		const rest = normalised.slice(end + 4).replace(/^\n/, '');
		const meta: Record<string, string> = {};
		for (const line of front.split('\n')) {
			const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
			if (!match) continue;
			let value = match[2]!.trim();
			if (value.startsWith('"') && value.endsWith('"')) {
				try {
					value = JSON.parse(value);
				} catch {
					value = value.slice(1, -1);
				}
			} else if (value.startsWith("'") && value.endsWith("'")) {
				value = value.slice(1, -1);
			}
			meta[match[1]!] = value;
		}
		return { meta, body: rest };
	}

	function parseTags(raw: string | undefined): string[] {
		if (!raw) return [];
		try {
			const parsed = JSON.parse(raw);
			if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
		} catch {
			/* fall through */
		}
		return raw
			.replace(/^\[|\]$/g, '')
			.split(',')
			.map((tag) => tag.trim().replace(/^["']|["']$/g, ''))
			.filter(Boolean);
	}

	function buildFile(markdownBody: string = body): string {
		const cleanTags = tags
			.split(',')
			.map((tag) => tag.trim())
			.filter(Boolean);
		const lines = ['---'];
		lines.push(`title: ${JSON.stringify(title.trim())}`);
		lines.push(`description: ${JSON.stringify(description.trim())}`);
		lines.push(`date: ${JSON.stringify(date.trim())}`);
		if (existingUpdated.trim()) lines.push(`updated: ${JSON.stringify(existingUpdated.trim())}`);
		lines.push(`tags: [${cleanTags.map((tag) => JSON.stringify(tag)).join(', ')}]`);
		if (cover.trim()) lines.push(`cover: ${JSON.stringify(cover.trim())}`);
		lines.push(`draft: ${draft ? 'true' : 'false'}`);
		lines.push('---', '');
		return `${lines.join('\n')}${markdownBody.replace(/^\n+/, '')}`;
	}

	async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
		return fetch(`${API}${path}`, {
			...init,
			headers: { ...headers(), ...(init.headers ?? {}) }
		});
	}

	function setEditorMarkdown(value: string): void {
		body = value;
		if (editor) editor.value(value);
		else pendingMarkdown = value;
	}

	async function initEditor(): Promise<void> {
		if (editor || !editorTextarea) return;
		await tick();
		if (editor || !editorTextarea) return;
		const initialValue = pendingMarkdown ?? body;
		pendingMarkdown = null;
		const mod = await import('easymde');
		const EasyMDEClass = mod.default;
		const instance = new EasyMDEClass({
			element: editorTextarea,
			autoDownloadFontAwesome: false,
			spellChecker: false,
			autofocus: false,
			status: ['lines', 'words'],
			minHeight: '460px',
			maxHeight: '760px',
			initialValue,
			placeholder:
				'Write Markdown here… Use the toolbar, select text to format, or switch to side-by-side preview.',
			toolbar: [
				'bold',
				'italic',
				'heading',
				'strikethrough',
				'|',
				'quote',
				'unordered-list',
				'ordered-list',
				'check-list',
				'|',
				'code',
				'table',
				'horizontal-rule',
				'|',
				'link',
				'image',
				'|',
				'preview',
				'side-by-side',
				'fullscreen',
				'|',
				'undo',
				'redo'
			],
			uploadImage: true,
			imageAccept: 'image/*',
			imageUploadFunction: (
				file: File,
				onSuccess: (url: string) => void,
				onError: (errorMessage: string) => void
			) => {
				void uploadImageToGithub(file, file.name)
					.then((url) => onSuccess(url))
					.catch((error) => {
						const message = error instanceof Error ? error.message : 'Image upload failed.';
						setStatus('error', message);
						onError(message);
					});
			},
			renderingConfig: { singleLineBreaks: false }
		}) as unknown as MarkdownEditorInstance;
		editor = instance;
		body = instance.value();
		instance.codemirror.on('change', () => {
			body = editor?.value() ?? '';
		});
		editorReady = true;
	}

	async function loadPosts(): Promise<void> {
		if (!token.trim()) {
			setStatus('error', 'Enter a GitHub token first.');
			return;
		}
		loadingList = true;
		setStatus('idle', 'Validating token and loading posts…');
		try {
			const response = await apiFetch(
				`/repos/${repo.trim()}/contents/src/content/blog?ref=${encodeURIComponent(branch.trim())}`
			);
			if (!response.ok) {
				const data = await response.json().catch(() => ({}));
				throw new Error(data.message ?? `GitHub returned ${response.status}`);
			}
			const data = (await response.json()) as Array<{
				name: string;
				path: string;
				sha: string;
				type: string;
			}>;
			posts = data
				.filter((entry) => entry.type === 'file' && entry.name.endsWith('.md'))
				.map((entry) => ({ name: entry.name, path: entry.path, sha: entry.sha }))
				.sort((a, b) => a.name.localeCompare(b.name));
			authed = true;
			try {
				if (remember) localStorage.setItem('blog-github-token', token.trim());
				else {
					localStorage.removeItem('blog-github-token');
					sessionStorage.setItem('blog-github-token', token.trim());
				}
			} catch {
				/* ignore storage failures */
			}
			setStatus('idle', '');
			await tick();
			await initEditor();
		} catch (error) {
			authed = false;
			setStatus('error', error instanceof Error ? error.message : 'Could not connect to GitHub.');
		} finally {
			loadingList = false;
		}
	}

	function disconnect(): void {
		if (editor) {
			try {
				editor.toTextArea();
			} catch {
				/* ignore */
			}
			editor = null;
		}
		editorReady = false;
		authed = false;
		posts = [];
		busy = false;
		token = '';
		remember = false;
		setStatus('idle', '');
		try {
			localStorage.removeItem('blog-github-token');
			sessionStorage.removeItem('blog-github-token');
		} catch {
			/* ignore */
		}
	}

	function newPost(): void {
		mode = 'new';
		slug = '';
		title = '';
		description = '';
		date = new Date().toISOString().slice(0, 10);
		tags = '';
		cover = '';
		draft = false;
		sha = '';
		existingUpdated = '';
		setEditorMarkdown('');
		setStatus('idle', '');
	}

	async function openPost(post: RepoFile): Promise<void> {
		if (!token.trim()) return;
		busy = true;
		setStatus('idle', '');
		try {
			const response = await apiFetch(
				`/repos/${repo.trim()}/contents/${post.path}?ref=${encodeURIComponent(branch.trim())}`
			);
			if (!response.ok) {
				const data = await response.json().catch(() => ({}));
				throw new Error(data.message ?? `GitHub returned ${response.status}`);
			}
			const data = (await response.json()) as { content: string; sha: string };
			const raw = b64Decode(data.content);
			const parsed = parseFile(raw);
			mode = 'edit';
			slug = post.name.replace(/\.md$/i, '');
			title = parsed.meta.title ?? '';
			description = parsed.meta.description ?? '';
			date = parsed.meta.date ?? new Date().toISOString().slice(0, 10);
			tags = parseTags(parsed.meta.tags).join(', ');
			cover = parsed.meta.cover ?? '';
			draft = parsed.meta.draft === 'true';
			existingUpdated = parsed.meta.updated ?? '';
			sha = data.sha || post.sha;
			const markdownBody = parsed.body.replace(/^\n+/, '');
			body = markdownBody;
			setEditorMarkdown(markdownBody);
			setStatus('ok', `Editing ${post.name}.`);
		} catch (error) {
			setStatus('error', error instanceof Error ? error.message : 'Failed to open post.');
		} finally {
			busy = false;
		}
	}

	async function uploadImageToGithub(blob: Blob, originalName?: string): Promise<string> {
		if (!token.trim()) throw new Error('Enter a GitHub token first.');
		const fallbackExt = blob.type.includes('png')
			? 'png'
			: blob.type.includes('jpeg') || blob.type.includes('jpg')
				? 'jpg'
				: blob.type.includes('webp')
					? 'webp'
					: blob.type.includes('gif')
						? 'gif'
						: 'png';
		const rawName = (originalName ?? `image.${fallbackExt}`).split('/').pop() ?? `image.${fallbackExt}`;
		const safeName = `${Date.now()}-${rawName.toLowerCase().replace(/[^a-z0-9._-]+/g, '-')}`;
		const path = `static/blog/${safeName}`;
		const bytes = new Uint8Array(await blob.arrayBuffer());
		let binary = '';
		const chunk = 0x8000;
		for (let i = 0; i < bytes.length; i += chunk) {
			binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
		}
		const response = await apiFetch(`/repos/${repo.trim()}/contents/${path}`, {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				message: `Upload blog image: ${safeName}`,
				content: btoa(binary),
				branch: branch.trim()
			})
		});
		if (!response.ok) {
			const data = await response.json().catch(() => ({}));
			throw new Error(data.message ?? `Image upload failed (${response.status})`);
		}
		return `/blog/${safeName}`;
	}

	async function uploadCover(event: Event): Promise<void> {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		uploadBusy = true;
		setStatus('idle', 'Uploading cover…');
		try {
			cover = await uploadImageToGithub(file, file.name);
			setStatus('ok', `Uploaded cover to ${cover}. Publish the post to save its path.`);
		} catch (error) {
			setStatus('error', error instanceof Error ? error.message : 'Cover upload failed.');
		} finally {
			uploadBusy = false;
			input.value = '';
		}
	}

	async function publish(): Promise<void> {
		if (!token.trim()) {
			setStatus('error', 'Enter a GitHub token first.');
			return;
		}
		if (!title.trim()) {
			setStatus('error', 'Title is required.');
			return;
		}
		const finalSlug = slugify(slug.trim() || title.trim());
		if (!finalSlug) {
			setStatus('error', 'Slug is required.');
			return;
		}
		if (!date.trim()) {
			setStatus('error', 'Date is required.');
			return;
		}
		busy = true;
		setStatus('idle', 'Publishing…');
		try {
			const path = `src/content/blog/${finalSlug}.md`;
			let fileSha = mode === 'edit' ? sha : '';
			if (mode === 'edit' && !fileSha) {
				const lookup = await apiFetch(
					`/repos/${repo.trim()}/contents/${path}?ref=${encodeURIComponent(branch.trim())}`
				);
				if (lookup.ok) {
					const found = (await lookup.json()) as { sha: string };
					fileSha = found.sha;
				}
			}
			const response = await apiFetch(`/repos/${repo.trim()}/contents/${path}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					message: `${mode === 'edit' ? 'Edit' : 'Create'} blog post: ${title.trim()}`,
					content: b64Encode(buildFile(editor?.value() ?? body)),
					branch: branch.trim(),
					...(fileSha ? { sha: fileSha } : {})
				})
			});
			if (!response.ok) {
				const data = await response.json().catch(() => ({}));
				throw new Error(data.message ?? `Publish failed (${response.status})`);
			}
			const result = (await response.json()) as {
				commit?: { html_url?: string };
				content?: { sha?: string };
			};
			slug = finalSlug;
			mode = 'edit';
			if (result.content?.sha) sha = result.content.sha;
			const commitUrl = result.commit?.html_url;
			const successMessage = commitUrl
				? `Pushed to ${branch.trim()}. Commit: ${commitUrl}`
				: `Pushed ${path} to ${branch.trim()}. Your host will rebuild /blog/${finalSlug}.`;
			await loadPosts();
			setStatus('ok', successMessage);
		} catch (error) {
			setStatus('error', error instanceof Error ? error.message : 'Publish failed.');
		} finally {
			busy = false;
		}
	}

	onMount(() => {
		void (async () => {
			try {
				const saved = localStorage.getItem('blog-github-token');
				const temp = sessionStorage.getItem('blog-github-token');
				if (saved) {
					token = saved;
					remember = true;
				} else if (temp) {
					token = temp;
				}
			} catch {
				/* ignore */
			}
			if (token) await loadPosts();
		})();

		return () => {
			if (editor) {
				try {
					editor.toTextArea();
				} catch {
					/* ignore */
				}
				editor = null;
			}
		};
	});
</script>

<svelte:head>
	<title>Write — Blog editor — Adrián Fernández</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="write-page" style={`--grid:${GRID_SIZE}px`}>
	{#if !authed}
		<WriteGateLayout
			bind:token
			bind:remember
			loading={loadingList}
			{status}
			{videos}
			onsubmit={(event) => {
				event.preventDefault();
				void loadPosts();
			}}
		/>
	{:else}
		<GridBackdrop anchorSelector=".write-inner" />
		<div class="write-inner">
			<PageBar tag="header">
				<Link href="/" tone="muted" direction="back">Home</Link>
				<Text variant="meta" tone="muted">Write — Markdown editor</Text>
				<nav class="wr-nav" aria-label="Write navigation">
					<Link href="/blog" tone="muted">All notes</Link>
				</nav>
			</PageBar>

			<main class="wr-main">
				{#if status.text}
					<div class="wr-status">
						<Status kind={status.kind} text={status.text} />
					</div>
				{/if}

				<div class="wr-layout">
					<aside class="wr-index" aria-label="Blog posts">
						<Corners size={GRID_SIZE} />
						<header class="wr-panel-head wr-index-head">
							<Text variant="meta" tone="red">Notes / {String(posts.length).padStart(2, '0')}</Text>
							<div class="wr-index-actions">
								<Button size="sm" label="New" onclick={newPost} />
								<Button
									size="sm"
									variant="ghost"
									label={loadingList ? 'Loading' : 'Refresh'}
									onclick={loadPosts}
									disabled={loadingList}
								/>
							</div>
						</header>
						<ol class="wr-post-list">
							{#each posts as post, i (post.path)}
								<li>
									<ListRow
										index={i}
										label={post.name.replace(/\.md$/i, '')}
										current={mode === 'edit' && slug === post.name.replace(/\.md$/i, '')}
										disabled={busy}
										onclick={() => openPost(post)}
									/>
								</li>
							{:else}
								<li class="wr-empty">
									<Text variant="caption" tone="muted">No posts in src/content/blog.</Text>
								</li>
							{/each}
						</ol>
					</aside>

					<section class="wr-editor" aria-label="Post editor">
						<Corners size={GRID_SIZE} />
						<header class="wr-panel-head wr-editor-head">
							<div class="wr-editor-title">
								<Text variant="meta" tone="red">{mode === 'edit' ? 'Edit note' : 'New note'}</Text>
								<Text variant="meta" tone="muted">{slug || 'untitled'}</Text>
							</div>
							<Button
								variant="solid"
								label={busy ? 'Pushing' : 'Publish'}
								onclick={publish}
								disabled={busy || !editorReady}
							/>
						</header>

						<div class="wr-meta-grid">
							<div class="wr-field wr-field--wide">
								<Input label="Title" bind:value={title} placeholder="Post title" />
							</div>
							<div class="wr-field">
								<Input label="Date" type="date" bind:value={date} />
							</div>
							<div class="wr-field">
								<Input label="Slug / filename" bind:value={slug} placeholder="my-post" spellcheck="false" />
							</div>
							<div class="wr-field">
								<Input label="Tags" bind:value={tags} placeholder="sveltekit, notes" />
							</div>
							<div class="wr-field">
								<Input label="Cover path" bind:value={cover} placeholder="/blog/cover.png" spellcheck="false" />
							</div>
							<div class="wr-field">
								<Input label="Description" bind:value={description} placeholder="Short summary" />
							</div>
							<div class="wr-upload">
								<FileInput
									label="Upload cover"
									accept="image/*"
									value={cover}
									disabled={uploadBusy}
									onchange={uploadCover}
								/>
							</div>
							<div class="wr-check--draft">
								<Checkbox label="Draft — hidden from production" bind:checked={draft} />
							</div>
						</div>

						<div class="wr-editor-body">
							<Text variant="meta" tone="muted">Markdown body</Text>
							<div class="wr-editor-host">
								<textarea bind:this={editorTextarea} aria-label="Markdown body"></textarea>
							</div>
						</div>

						{#if cover.trim()}
							<div class="wr-cover">
								<Cover src={cover.trim()} ratio="16 / 9" />
							</div>
						{/if}
					</section>
				</div>
			</main>
		</div>
	{/if}
</div>

<style>
	:global(html),
	:global(body) {
		margin: 0;
	}

	.write-page {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		position: relative;
		min-height: 100svh;
		background: var(--site-bg, #050508);
		color: var(--site-text, #f7f5ee);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		-webkit-font-smoothing: antialiased;
	}

	.write-inner {
		position: relative;
		z-index: 2;
		width: calc(var(--grid) * 47);
		max-width: 100%;
		margin: 0 auto;
		padding: var(--grid);
		box-sizing: border-box;
	}

	.wr-nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0 18px;
	}

	.wr-main {
		margin-top: calc(var(--grid) * 2);
	}

	.wr-status {
		margin-bottom: var(--grid);
	}

	.wr-layout {
		display: grid;
		grid-template-columns: calc(var(--grid) * 11) minmax(0, 1fr);
		gap: var(--grid);
		align-items: start;
	}

	.wr-index,
	.wr-editor {
		--field-live: var(--site-live, #ff3b30);
		--field-ink: var(--site-ink, #050508);
		--field-text: var(--site-text, #f7f5ee);
		--field-text-color: var(--site-text, #f7f5ee);
		--field-surface: var(--site-surface, #08080c);
		position: relative;
		box-sizing: border-box;
		padding: var(--grid);
		background: var(--site-surface, #08080c);
		min-width: 0;
	}

	.wr-index {
		position: sticky;
		top: var(--grid);
	}

	.wr-editor {
		display: flex;
		flex-direction: column;
		gap: var(--grid);
	}

	.wr-panel-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 12px 18px;
		padding-bottom: 12px;
		border-bottom: 1px dotted color-mix(in srgb, var(--site-live, #ff3b30) 26%, transparent);
	}

	.wr-index-head {
		flex-direction: column;
		align-items: flex-start;
	}

	.wr-index-actions {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
	}

	.wr-editor-title {
		display: flex;
		flex-direction: column;
		gap: 0;
		min-width: 0;
	}

	.wr-post-list {
		display: flex;
		flex-direction: column;
		gap: 0;
		margin: calc(var(--grid) / 2) 0 0;
		padding: 0;
		list-style: none;
	}

	.wr-empty {
		padding: 12px 0;
	}

	.wr-meta-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--grid);
		align-items: start;
	}

	.wr-field,
	.wr-upload,
	.wr-check--draft {
		min-width: 0;
	}

	.wr-field--wide {
		grid-column: span 2;
	}

	.wr-upload {
		display: flex;
		flex-direction: column;
		gap: 0;
	}

	.wr-check--draft {
		display: flex;
		align-items: center;
		min-height: calc(var(--grid) * 2);
	}

	.wr-editor-body {
		display: flex;
		flex-direction: column;
		gap: calc(var(--grid) / 2);
		min-width: 0;
	}

	.wr-editor-host {
		width: 100%;
		min-width: 0;
		max-width: 100%;
		overflow: hidden;
		background: var(--site-bg, #050508);
		color: var(--site-text, #f7f5ee);
	}

	.wr-editor-host :global(.EasyMDEContainer) {
		display: block;
		width: 100%;
		max-width: 100%;
	}

	.wr-editor-host :global(.editor-toolbar) {
		display: flex;
		flex-wrap: wrap;
		gap: 0;
		padding: 6px 8px;
		border: 0;
		border-bottom: 1px dotted color-mix(in srgb, var(--site-live, #ff3b30) 28%, transparent);
		background: var(--site-bg, #050508);
		opacity: 1;
	}

	.wr-editor-host :global(.editor-toolbar::before),
	.wr-editor-host :global(.editor-toolbar::after) {
		display: none;
	}

	.wr-editor-host :global(.editor-toolbar button) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--grid);
		height: var(--grid);
		padding: 0;
		color: var(--site-text, #f7f5ee) !important;
		border: 0;
		border-radius: 0;
		background: transparent;
	}

	.wr-editor-host :global(.editor-toolbar button:hover),
	.wr-editor-host :global(.editor-toolbar button.active) {
		background: color-mix(in srgb, var(--site-live, #ff3b30) 20%, transparent);
		color: var(--site-live, #ff3b30) !important;
		border-color: transparent;
	}

	.wr-editor-host :global(.editor-toolbar i.separator) {
		width: 1px;
		margin: 4px 6px;
		border-color: color-mix(in srgb, var(--site-text, #f7f5ee) 18%, transparent);
	}

	.wr-editor-host :global(.EasyMDEContainer .CodeMirror) {
		width: 100%;
		max-width: 100%;
		border: 0;
		background: var(--site-bg, #050508);
		color: var(--site-text, #f7f5ee);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 12px;
		line-height: var(--grid);
		padding: var(--grid);
		box-sizing: border-box;
	}

	.wr-editor-host :global(.EasyMDEContainer .CodeMirror-scroll) {
		min-height: auto;
	}

	.wr-editor-host :global(.EasyMDEContainer .CodeMirror-cursor) {
		border-left-color: var(--site-text, #f7f5ee);
	}

	.wr-editor-host :global(.EasyMDEContainer .CodeMirror-selected) {
		background: color-mix(in srgb, var(--site-live, #ff3b30) 22%, transparent) !important;
	}

	.wr-editor-host :global(.cm-s-easymde .cm-header) {
		color: var(--site-live, #ff3b30);
	}

	.wr-editor-host :global(.cm-s-easymde .cm-link),
	.wr-editor-host :global(.cm-s-easymde .cm-url),
	.wr-editor-host :global(.cm-s-easymde .cm-string) {
		color: color-mix(in srgb, var(--site-live, #ff3b30) 55%, var(--site-text, #f7f5ee));
	}

	.wr-editor-host :global(.cm-s-easymde .cm-quote) {
		color: color-mix(in srgb, var(--site-text, #f7f5ee) 62%, transparent);
	}

	.wr-editor-host :global(.cm-s-easymde .cm-comment) {
		background: color-mix(in srgb, var(--site-live, #ff3b30) 8%, transparent);
		color: var(--site-text, #f7f5ee);
	}

	.wr-editor-host :global(.editor-statusbar) {
		padding: 0 var(--grid);
		border-top: 1px dotted color-mix(in srgb, var(--site-live, #ff3b30) 22%, transparent);
		background: var(--site-bg, #050508);
		color: color-mix(in srgb, var(--site-text, #f7f5ee) 52%, transparent);
		font-size: 10px;
		line-height: var(--grid);
	}

	.wr-editor-host :global(.editor-preview),
	.wr-editor-host :global(.editor-preview-side) {
		border-color: color-mix(in srgb, var(--site-live, #ff3b30) 30%, transparent);
		background: var(--site-bg, #050508);
		color: var(--site-text, #f7f5ee);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 12px;
		line-height: var(--grid);
	}

	.wr-editor-host :global(.editor-preview h1),
	.wr-editor-host :global(.editor-preview h2),
	.wr-editor-host :global(.editor-preview-side h1),
	.wr-editor-host :global(.editor-preview-side h2) {
		font-family: 'Cabinet Grotesk', 'Helvetica Neue', sans-serif;
		color: var(--site-text, #f7f5ee);
	}

	.wr-editor-host :global(.editor-preview pre),
	.wr-editor-host :global(.editor-preview-side pre) {
		background: var(--site-surface, #08080c);
		border: 1px dotted color-mix(in srgb, var(--site-live, #ff3b30) 25%, transparent);
	}

	.wr-editor-host :global(.editor-preview a),
	.wr-editor-host :global(.editor-preview-side a) {
		color: var(--site-live, #ff3b30);
	}

	.wr-cover {
		display: flex;
		align-items: center;
		gap: 12px;
		padding-top: var(--grid);
		border-top: 1px dotted color-mix(in srgb, var(--site-text, #f7f5ee) 12%, transparent);
	}

	@media (max-width: 1180px) {
		.write-inner {
			width: calc(var(--grid) * 35);
		}
	}

	@media (max-width: 1040px) {
		.wr-layout {
			grid-template-columns: 1fr;
		}

		.wr-index {
			position: static;
		}

		.wr-index-head {
			flex-direction: row;
			align-items: center;
		}

		.wr-index-actions {
			flex-direction: row;
			flex-wrap: wrap;
		}

		.wr-post-list {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 0 16px;
		}
	}

	@media (max-width: 880px) {
		.write-inner {
			width: calc(var(--grid) * 31);
		}

		.wr-meta-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.wr-field--wide {
			grid-column: span 2;
		}
	}

	@media (max-width: 760px) {
		.write-inner {
			width: calc(var(--grid) * 14);
		}

		.wr-post-list {
			grid-template-columns: 1fr;
		}

		.wr-meta-grid {
			grid-template-columns: 1fr;
		}

		.wr-field--wide {
			grid-column: auto;
		}

		.wr-editor-host :global(.EasyMDEContainer .CodeMirror) {
			padding: 12px;
		}
	}
</style>

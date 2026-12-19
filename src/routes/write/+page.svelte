<script lang="ts">
	import { onMount, tick } from 'svelte';
	import 'easymde/dist/easymde.min.css';
	import '@fortawesome/fontawesome-free/css/all.min.css';
	import { GRID_SIZE } from '$lib/const/grid';
	import Button from '$lib/components/Button.svelte';
	import Checkbox from '$lib/components/Checkbox.svelte';
	import Cover from '$lib/components/Cover.svelte';
	import FileInput from '$lib/components/FileInput.svelte';
	import ListRow from '$lib/components/ListRow.svelte';
	import Status from '$lib/components/Status.svelte';
	import Corners from '$lib/components/Corners.svelte';
	import Input from '$lib/components/Input.svelte';
	import Stripe from '$lib/components/Stripe.svelte';
	import WriteGateLayout from '$lib/components/WriteGateLayout.svelte';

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

	const videos = [
		{
			id: 'lkGzhR-Cobs',
			title: 'GitHub token setup',
			href: 'https://www.youtube.com/watch?v=lkGzhR-Cobs'
		},
		{
			id: 'LxeclcePg-c',
			title: 'Markdown on GitHub',
			href: 'https://www.youtube.com/watch?v=LxeclcePg-c'
		},
		{
			id: '_PPWWRV6gbA',
			title: 'Markdown crash course',
			href: 'https://www.youtube.com/watch?v=_PPWWRV6gbA'
		}
	];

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

<div class="write-page">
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
		<main class="wr-main">
			<section class="wr-workspace">
				{#if status.text}
					<Status kind={status.kind} text={status.text} />
				{/if}

				<div class="wr-layout">
					<aside class="wr-index field-field-bg" aria-label="Blog posts">
						<Corners size={GRID_SIZE} />
						<div class="wr-index-head">
							<div class="wr-index-actions">
								<Button size="sm" label="+ New" onclick={newPost} />
								<Button
									size="sm"
									variant="ghost"
									label={loadingList ? 'Loading' : 'Refresh'}
									onclick={loadPosts}
									disabled={loadingList}
								/>
							</div>
						</div>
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
								<li class="wr-empty">No posts in src/content/blog.</li>
							{/each}
						</ol>
						<div class="wr-index-cells" aria-hidden="true">
							<Stripe count={7} seed={0} size={GRID_SIZE} />
						</div>
					</aside>

					<section class="wr-editor field-field-bg" aria-label="Post editor">
						<Corners size={GRID_SIZE} />
						<header class="wr-editor-head">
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
								<Input label="Slug / filename" bind:value={slug} placeholder="my-post" spellcheck="false" />
							</div>
							<div class="wr-field">
								<Input label="Date" type="date" bind:value={date} />
							</div>
							<div class="wr-field">
								<Input label="Tags" bind:value={tags} placeholder="sveltekit, notes" />
							</div>
							<div class="wr-field">
								<Input label="Description" bind:value={description} placeholder="Short summary" />
							</div>
							<div class="wr-field">
								<Input label="Cover path" bind:value={cover} placeholder="/blog/cover.png" spellcheck="false" />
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
							<div class="wr-editor-host field-field-bg">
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
			</section>
		</main>
	{/if}
</div>

<style>
	:global(html),
	:global(body) {
		margin: 0;
	}

	.write-page {
		position: relative;
		min-height: 100svh;
		background: var(--site-bg, #050508);
		color: var(--site-text, #f7f5ee);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		-webkit-font-smoothing: antialiased;
	}

	.wr-main {
		position: relative;
		z-index: 2;
		width: min(100%, 1360px);
		margin: 0 auto;
		padding: 42px clamp(14px, 3.2vw, 42px) 90px;
		box-sizing: border-box;
	}

	.wr-workspace {
		position: relative;
	}

	.wr-layout {
		display: grid;
		grid-template-columns: 300px minmax(0, 1fr);
		gap: 20px;
		align-items: start;
	}

	.wr-index {
		position: sticky;
		top: 70px;

		padding: 24px;
		box-sizing: border-box;
	}

	.wr-index-head {
		display: flex;
		justify-content: flex-end;
		padding-bottom: 11px;
		border-bottom: 1px dotted rgba(255, 59, 48, 0.24);
	}

	.wr-index-actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 4px;
	}

	.wr-post-list {
		display: flex;
		flex-direction: column;
		margin: 10px 0 0;
		padding: 0;
		list-style: none;
	}

	.wr-post-row {
		display: grid;
		grid-template-columns: 20px minmax(0, 1fr) 12px;
		align-items: center;
		gap: 7px;
		width: 100%;
		padding: 8px 3px;
		border: 0;
		border-bottom: 1px dotted rgba(247, 245, 238, 0.09);
		border-radius: 0;
		background: transparent;
		color: color-mix(in srgb, var(--site-text, #f7f5ee) 76%, transparent);
		font: inherit;
		font-size: 9.5px;
		line-height: 1.35;
		text-align: left;
		cursor: pointer;
	}

	.wr-post-num {
		color: var(--site-live, #ff3b30);
		font-size: 8px;
	}

	.wr-post-title {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.wr-post-arrow {
		color: var(--site-live, #ff3b30);
		opacity: 0;
	}

	.wr-post-row:hover,
	.wr-post-row:focus-visible,
	.wr-post-row.is-current {
		background: color-mix(in srgb, var(--site-live, #ff3b30) 10%, transparent);
		color: var(--site-text, #f7f5ee);
		outline: none;
	}

	.wr-post-row.is-current .wr-post-arrow,
	.wr-post-row:hover .wr-post-arrow {
		opacity: 1;
	}

	.wr-empty {
		padding: 12px 3px;
		color: color-mix(in srgb, var(--site-text, #f7f5ee) 45%, transparent);
		font-size: 9px;
		line-height: 1.5;
	}

	.wr-index-cells {
		display: flex;
		flex-wrap: wrap;
		gap: 3px;
		margin-top: 18px;
		padding-top: 12px;
		border-top: 1px dotted color-mix(in srgb, var(--site-live, #ff3b30) 22%, transparent);
	}

	.wr-editor {
		position: relative;
		min-width: 0;

		padding: 18px;
		box-sizing: border-box;
	}

	.wr-editor-head {
		display: flex;
		justify-content: flex-end;
		padding-bottom: 16px;
		margin-bottom: 16px;
		border-bottom: 1px dotted rgba(255, 59, 48, 0.24);
	}

	.wr-meta-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 13px 12px;
		padding-bottom: 16px;
		border-bottom: 1px dotted rgba(247, 245, 238, 0.1);
	}

	.wr-field {
		min-width: 0;
	}

	.wr-upload {
		display: flex;
		flex-direction: column;
		gap: 7px;
		min-width: 0;
	}

	.wr-field-label {
		color: color-mix(in srgb, var(--site-text, #f7f5ee) 52%, transparent);
		font-size: 8px;
		letter-spacing: 0.11em;
		line-height: 1;
		text-transform: uppercase;
	}

	.wr-field--wide {
		grid-column: span 2;
	}
	.wr-check--draft {
		display: flex;
		align-items: flex-end;
		grid-column: span 2;
		padding-bottom: 7px;
	}

	.wr-file {
		width: 100%;
		min-height: 36px;
		box-sizing: border-box;
		padding: 7px;
		border: 0;
		background: var(--site-surface, #08080c);
		color: color-mix(in srgb, var(--site-text, #f7f5ee) 72%, transparent);
		font: inherit;
		font-size: 9px;
	}

	.wr-editor-body {
		margin-top: 16px;
	}

	.wr-editor-host {
		border: 0;
		background: var(--site-surface, #08080c);
		color: var(--site-text, #f7f5ee);
	}

	.wr-editor-host :global(.EasyMDEContainer) {
		display: block;
	}

	.wr-editor-host :global(.editor-toolbar) {
		border: 0;
		border-bottom: 1px dotted rgba(255, 59, 48, 0.28);
		background: var(--site-surface, #08080c);
		opacity: 1;
	}

	.wr-editor-host :global(.editor-toolbar button) {
		color: var(--site-text, #f7f5ee) !important;
		border: 0;
		border-radius: 0;
	}

	.wr-editor-host :global(.editor-toolbar button:hover),
	.wr-editor-host :global(.editor-toolbar button.active) {
		background: color-mix(in srgb, var(--site-live, #ff3b30) 20%, transparent);
		color: var(--site-live, #ff3b30) !important;
		border-color: transparent;
	}

	.wr-editor-host :global(.editor-toolbar i.separator) {
		border-color: color-mix(in srgb, var(--site-text, #f7f5ee) 18%, transparent);
	}

	.wr-editor-host :global(.EasyMDEContainer .CodeMirror) {
		border: 0;
		background: var(--site-surface, #08080c);
		color: var(--site-text, #f7f5ee);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 11.5px;
		line-height: 1.7;
		padding: 8px 6px;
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
		color: #ffb18a;
	}

	.wr-editor-host :global(.cm-s-easymde .cm-quote) {
		color: color-mix(in srgb, var(--site-text, #f7f5ee) 62%, transparent);
	}

	.wr-editor-host :global(.cm-s-easymde .cm-comment) {
		background: color-mix(in srgb, var(--site-live, #ff3b30) 8%, transparent);
		color: var(--site-text, #f7f5ee);
	}

	.wr-editor-host :global(.editor-statusbar) {
		border-top: 1px dotted color-mix(in srgb, var(--site-live, #ff3b30) 22%, transparent);
		background: var(--site-surface, #08080c);
		color: color-mix(in srgb, var(--site-text, #f7f5ee) 52%, transparent);
		font-size: 8.5px;
	}

	.wr-editor-host :global(.editor-preview),
	.wr-editor-host :global(.editor-preview-side) {
		border-color: color-mix(in srgb, var(--site-live, #ff3b30) 30%, transparent);
		background: var(--site-surface, #08080c);
		color: var(--site-text, #f7f5ee);
		font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
		font-size: 11px;
		line-height: 1.7;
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
		background: var(--site-bg, #050508);
		border: 1px dotted rgba(255, 59, 48, 0.25);
	}

	.wr-editor-host :global(.editor-preview a),
	.wr-editor-host :global(.editor-preview-side a) {
		color: var(--site-live, #ff3b30);
	}

	.wr-cover {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-top: 14px;
		padding-top: 12px;
		border-top: 1px dotted rgba(247, 245, 238, 0.1);
		color: color-mix(in srgb, var(--site-text, #f7f5ee) 52%, transparent);
		font-size: 9px;
	}

	.wr-cover img {
		width: 128px;
		height: 72px;
		object-fit: cover;
		border: 1px dotted rgba(255, 59, 48, 0.38);
	}

	@media (max-width: 1000px) {
		.wr-layout {
			grid-template-columns: 1fr;
		}

		.wr-index {
			position: static;
		}

		.wr-post-list {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 0 12px;
		}

		.wr-meta-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

	}

	@media (max-width: 680px) {
		.wr-main {
			padding: 22px 12px 70px;
		}

	.wr-connect-body {
			grid-template-columns: 1fr;
		}

		.wr-editor {
			padding: 13px;
		}

		.wr-meta-grid {
			grid-template-columns: 1fr;
		}

		.wr-field--wide,
		.wr-check--draft {
			grid-column: auto;
		}

		.wr-editor-host :global(.editor-toolbar) {
			flex-wrap: wrap;
		}

		.wr-details-grid {
			grid-template-columns: 1fr;
		}
	}
</style>

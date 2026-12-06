<!--
@component
Docs: FileUpload. A playground over its texts, the accepted files and its states, the files it
holds listed under it (the rejected ones with why), then a dropzone with a label and a hint, a
bare one, and a disabled one.
-->
<script lang="ts">
	import type { FileUploadFileError } from '@ark-ui/svelte';
	import { Card } from '#lib/components/card/index.js';
	import { FileUpload } from '#lib/components/file-upload/index.js';
	import Playground from '../playground/Playground.svelte';
	import { boolean, choice, number, text } from '../playground/controls';

	const types = {
		any: undefined,
		images: 'image/png,image/jpeg,image/webp',
		audio: 'audio/*'
	};

	const errors: Record<string, string> = {
		FILE_INVALID_TYPE: 'Not an accepted type',
		FILE_TOO_LARGE: 'Too large',
		FILE_TOO_SMALL: 'Too small',
		TOO_MANY_FILES: 'Too many files',
		FILE_EXISTS: 'Already added',
		FILE_INVALID: 'Not a valid file'
	};

	const removeLabel = (file: File) => `Remove ${file.name}`;
	const errorText = (error: FileUploadFileError) => errors[error] ?? error;
</script>

<div class="grid gap-4">
	<Playground
		description="Drop or browse files: it lists the files it accepts and those it rejects."
		controls={{
			label: text('Attachments'),
			prompt: text('Drop files here or click to browse'),
			hint: text('PNG, JPEG or WebP, up to 5 MiB'),
			accept: choice(['any', 'images', 'audio'] as const, 'images'),
			maxFiles: number(3, { min: 1, max: 10 }),
			maxFileSizeMiB: number(5, { min: 1, max: 100 }),
			allowDrop: boolean(true),
			directory: boolean(),
			disabled: boolean()
		}}
	>
		{#snippet example(values)}
			<div class="w-full max-w-md">
				<FileUpload
					label={values.label || undefined}
					prompt={values.prompt}
					hint={values.hint || undefined}
					accept={types[values.accept]}
					maxFiles={values.maxFiles}
					maxFileSize={values.maxFileSizeMiB * 1024 * 1024}
					allowDrop={values.allowDrop}
					directory={values.directory}
					disabled={values.disabled}
					{removeLabel}
					{errorText}
				/>
			</div>
		{/snippet}
	</Playground>
	<div class="grid gap-4 md:grid-cols-3">
		<Card title="Label and hint">
			<FileUpload
				label="Game icon"
				prompt="Drop an image or browse"
				hint="PNG or WebP, 512 × 512"
				accept="image/png,image/webp"
				maxFiles={1}
				{removeLabel}
				{errorText}
			/>
		</Card>
		<Card title="Prompt only">
			<FileUpload prompt="Drop files here or click to browse" {removeLabel} {errorText} />
		</Card>
		<Card title="Disabled">
			<FileUpload
				label="Soundtrack"
				prompt="Uploads are paused"
				hint="Audio files"
				disabled
				{removeLabel}
				{errorText}
			/>
		</Card>
	</div>
</div>

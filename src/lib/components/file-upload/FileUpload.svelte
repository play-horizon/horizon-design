<!--
@component
A dropzone that takes files by drop or by browsing (Ark FileUpload); `prompt` and `hint` are its
texts, and together name it for assistive technology, as they read on screen. Under it, the files
it holds: each accepted file by its name and its size (in Ark's `locale`), each rejected one by
its name and why it was refused (`errorText` of each of its errors, once each), in the danger
colour. Each file has a remove button, an icon button named by `removeLabel(file)`, also its
tooltip; once a file is removed, the focus goes back to the dropzone. A `disabled` dropzone is
dimmed, and its files can't be removed.
-->
<script lang="ts">
	import { FileUpload, type FileUploadFileError } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import MingcuteCloseLine from '~icons/mingcute/close-line';
	import MingcuteFileLine from '~icons/mingcute/file-line';
	import MingcuteFileUploadLine from '~icons/mingcute/file-upload-line';
	import IconButton from '../icon-button/IconButton.svelte';

	let {
		class: className = '',
		label,
		prompt,
		hint,
		accept,
		maxFiles,
		maxFileSize,
		removeLabel,
		errorText,
		...rest
	}: {
		/** Classes merged onto the root. */
		class?: string;
		/** The visible label above the dropzone. */
		label?: string;
		/** The dropzone's main text, the start of its accessible name, such as "Drop files here or click to browse". */
		prompt: string;
		/** A second line under the prompt, such as the accepted formats; the end of its accessible name. */
		hint?: string;
		/** The accepted file types, as in the file input's `accept` (`image/png,image/webp`). */
		accept?: string;
		/** How many files can be chosen at once. */
		maxFiles?: number;
		/** The largest accepted file, in bytes. */
		maxFileSize?: number;
		/** The name and tooltip of a file's remove button, such as `Remove ${file.name}`. */
		removeLabel: (file: File) => string;
		/**
		 * Why a file was refused, for one of its errors: Ark's code (`FILE_INVALID_TYPE`,
		 * `FILE_TOO_LARGE`, `FILE_TOO_SMALL`, `TOO_MANY_FILES`, `FILE_EXISTS`, `FILE_INVALID`) or
		 * one of the app's own `validate`, such as "Not an image".
		 */
		errorText: (error: FileUploadFileError) => string;
		/** Other props of Ark's `FileUpload.Root`, such as `onFileAccept`, `onFileReject` or `disabled`. */
		[key: string]: unknown;
	} = $props();

	let dropzone = $state<HTMLElement | null>(null);

	/** Removes a file, then gives the focus to the dropzone, as its button is gone with it. */
	function remove(removeFile: () => void) {
		removeFile();
		dropzone?.focus();
	}
</script>

<FileUpload.Root
	class={cn('relative flex flex-col gap-1.5', className)}
	data-slot="file-upload"
	{accept}
	{maxFiles}
	{maxFileSize}
	{...rest}
>
	{#if label}
		<FileUpload.Label class="block text-sm font-medium text-fg" data-slot="file-upload-label">
			{label}
		</FileUpload.Label>
	{/if}
	<!-- Named by its text, as it reads, rather than by Ark's label, which would leave the hint out. -->
	<FileUpload.Dropzone
		bind:ref={dropzone}
		aria-label={null}
		class={cn(
			'flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border bg-surface bg-linear-to-r from-transparent to-transparent p-8 text-center transition-colors hover:from-hover hover:to-hover data-disabled:pointer-events-none data-disabled:opacity-50 data-dragging:border-primary-strong data-dragging:bg-primary-subtle',
			focusRing.control
		)}
		data-slot="file-upload-dropzone"
	>
		<MingcuteFileUploadLine class="size-8 text-muted" aria-hidden="true" />
		<div>
			<p class="text-sm font-medium text-fg">{prompt}</p>
			{#if hint}
				<p class="mt-1 text-xs text-muted">{hint}</p>
			{/if}
		</div>
	</FileUpload.Dropzone>
	<FileUpload.Context>
		{#snippet render(api)}
			{@const locked = api().disabled || api().readOnly}
			{#if api().acceptedFiles.length > 0}
				<FileUpload.ItemGroup type="accepted" class="grid gap-1.5" data-slot="file-upload-items">
					{#each api().acceptedFiles as file (file)}
						<FileUpload.Item
							{file}
							class="flex items-center gap-2.5 rounded-lg border border-border bg-surface py-1 pr-1 pl-2.5 data-disabled:opacity-50"
							data-slot="file-upload-item"
						>
							<MingcuteFileLine class="size-4 shrink-0 text-muted" aria-hidden="true" />
							<div class="grid min-w-0 flex-1">
								<FileUpload.ItemName class="truncate text-sm text-fg" />
								<FileUpload.ItemSizeText class="text-xs text-muted tabular-nums" />
							</div>
							<IconButton
								label={removeLabel(file)}
								size="sm"
								disabled={locked}
								onclick={() => remove(() => api().deleteFile(file, 'accepted'))}
							>
								<MingcuteCloseLine aria-hidden="true" />
							</IconButton>
						</FileUpload.Item>
					{/each}
				</FileUpload.ItemGroup>
			{/if}
			{#if api().rejectedFiles.length > 0}
				<FileUpload.ItemGroup
					type="rejected"
					class="grid gap-1.5"
					data-slot="file-upload-rejections"
				>
					{#each api().rejectedFiles as rejection (rejection.file)}
						<FileUpload.Item
							file={rejection.file}
							class="flex items-center gap-2.5 rounded-lg border border-danger-border bg-danger-subtle py-1 pr-1 pl-2.5 data-disabled:opacity-50"
							data-slot="file-upload-item"
						>
							<MingcuteFileLine class="size-4 shrink-0 text-danger" aria-hidden="true" />
							<div class="grid min-w-0 flex-1">
								<FileUpload.ItemName class="truncate text-sm text-fg" />
								<!-- Once each: Ark's checks and the app's `validate` can give the same error twice,
								     which says nothing more and would repeat the key. -->
								{#each new Set(rejection.errors) as error (error)}
									<p class="text-xs text-danger" data-slot="file-upload-error">
										{errorText(error)}
									</p>
								{/each}
							</div>
							<IconButton
								label={removeLabel(rejection.file)}
								size="sm"
								disabled={locked}
								onclick={() => remove(() => api().deleteFile(rejection.file, 'rejected'))}
							>
								<MingcuteCloseLine aria-hidden="true" />
							</IconButton>
						</FileUpload.Item>
					{/each}
				</FileUpload.ItemGroup>
			{/if}
		{/snippet}
	</FileUpload.Context>
	<FileUpload.HiddenInput />
</FileUpload.Root>

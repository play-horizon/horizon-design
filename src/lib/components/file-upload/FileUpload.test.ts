/**
 * Tests of `FileUpload`: the dropzone is a button named by its text (the prompt and the hint)
 * rather than Ark's English default, holding no other control, and a disabled one is marked so,
 * which dims it; the files it holds are listed, an accepted one with its size and a rejected one
 * with why, each with a remove button named by the app, which gives the focus back to the dropzone.
 * @module
 */
import { describe, expect, it } from 'vitest';
import type { ComponentProps } from 'svelte';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import FileUpload from './FileUpload.svelte';

const texts = {
	removeLabel: (file: File) => `Remove ${file.name}`,
	errorText: (error: string) => (error === 'FILE_INVALID_TYPE' ? 'Not an image' : error)
};

/** Chooses `files` in the upload's file input, as the browser's file picker does. */
async function choose(container: HTMLElement, files: File[]) {
	const input = container.querySelector('input[type=file]');
	if (!(input instanceof HTMLInputElement)) throw new Error('no file input');
	Object.defineProperty(input, 'files', { value: files, configurable: true });
	await fireEvent.input(input);
}

describe('FileUpload', () => {
	it('names the dropzone by its prompt and hint, and nests no file input in it', () => {
		const { getByRole } = render(FileUpload, {
			prompt: 'Drop images here or browse',
			hint: 'PNG or WebP',
			...texts
		});
		const dropzone = getByRole('button', { name: 'Drop images here or browse PNG or WebP' });
		expect(dropzone.querySelector('input')).toBeNull();
	});

	it('marks a disabled dropzone', () => {
		const { getByRole } = render(FileUpload, {
			prompt: 'Drop images here',
			disabled: true,
			...texts
		});
		const dropzone = getByRole('button', { name: 'Drop images here' });
		expect(dropzone.getAttribute('aria-disabled')).toBe('true');
		expect(dropzone.hasAttribute('data-disabled')).toBe(true);
	});

	it('lists an accepted file with its size and a rejected one with why', async () => {
		const { container, getByRole, findByText } = render(FileUpload, {
			prompt: 'Drop images here',
			accept: 'image/png',
			maxFiles: 2,
			...texts
		});
		// 2000 bytes: Ark writes 2 kB, in decimal units (in its default `en-US` locale, here).
		const icon = new File([new Uint8Array(2000)], 'icon.png', { type: 'image/png' });
		const notes = new File(['notes'], 'notes.txt', { type: 'text/plain' });
		await choose(container, [icon, notes]);

		const accepted = (await findByText('icon.png')).closest('li');
		expect(accepted?.getAttribute('data-type')).toBe('accepted');
		expect(accepted?.textContent).toContain('2 kB');
		const rejected = (await findByText('notes.txt')).closest('li');
		expect(rejected?.getAttribute('data-type')).toBe('rejected');
		expect(rejected?.querySelector('[data-slot=file-upload-error]')?.textContent?.trim()).toBe(
			'Not an image'
		);
		expect(getByRole('button', { name: 'Remove icon.png' })).toBeTruthy();
		expect(getByRole('button', { name: 'Remove notes.txt' })).toBeTruthy();
	});

	it('shows an error given twice once', async () => {
		const { container, findByText } = render(FileUpload, {
			prompt: 'Drop images here',
			validate: () => ['NOT_SQUARE', 'NOT_SQUARE'],
			removeLabel: texts.removeLabel,
			errorText: () => 'Not square'
		});
		await choose(container, [new File(['icon'], 'icon.png', { type: 'image/png' })]);
		const rejected = (await findByText('icon.png')).closest('li');
		const errors = rejected?.querySelectorAll('[data-slot=file-upload-error]') ?? [];
		expect([...errors].map((error) => error.textContent?.trim())).toEqual(['Not square']);
	});

	it('removes a file and gives the focus back to the dropzone', async () => {
		const { container, getByRole, findByRole, queryByText } = render(FileUpload, {
			prompt: 'Drop images here',
			...texts
		});
		await choose(container, [new File(['icon'], 'icon.png', { type: 'image/png' })]);
		await fireEvent.click(await findByRole('button', { name: 'Remove icon.png' }));
		await waitFor(() => expect(queryByText('icon.png')).toBeNull());
		expect(document.activeElement).toBe(getByRole('button', { name: 'Drop images here' }));
	});

	it('requires the name of the remove buttons', () => {
		// @ts-expect-error `removeLabel` is required: a remove button shows only an icon.
		const props: ComponentProps<typeof FileUpload> = {
			prompt: 'Drop images here',
			errorText: texts.errorText
		};
		expect(props.removeLabel).toBeUndefined();
	});
});

/**
 * Tests of `Clipboard`: the value is a read-only text field named by `label`, shown or hidden; the
 * copy button copies the value, and its accessible name and its tooltip are the same
 * `triggerLabel`, before and after the copy, which the types require.
 * @module
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import Clipboard from './Clipboard.svelte';
import { tooltipOpenDelay } from '../../../test/tooltip';

describe('Clipboard', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('names the copy button in its tooltip, before and after the copy', async () => {
		vi.useFakeTimers();
		const writeText = vi.fn(() => Promise.resolve());
		vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
		const { getByRole } = render(Clipboard, {
			value: 'https://horizon.example/invite/42',
			label: 'Invite link',
			translations: { triggerLabel: (copied: boolean) => (copied ? 'Link copied' : 'Copy link') }
		});
		const openTooltip = () =>
			getByRole('tooltip', { hidden: true }).dataset.state === 'open'
				? getByRole('tooltip', { hidden: true }).textContent?.trim()
				: undefined;

		const button = getByRole('button', { name: 'Copy link' });
		await fireEvent.pointerMove(button, { pointerType: 'mouse' });
		await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
		expect(openTooltip()).toBe('Copy link');

		await fireEvent.click(button);
		expect(writeText).toHaveBeenCalledWith('https://horizon.example/invite/42');
		// The copy resolves the clipboard's promise first.
		await vi.advanceTimersByTimeAsync(0);
		expect(getByRole('button', { name: 'Link copied' })).toBe(button);
		expect(openTooltip()).toBe('Link copied');
	});

	it('shows the value in a read-only field named by its label', () => {
		const { getByRole, getByText } = render(Clipboard, {
			value: '7Kq2-Xr9P',
			label: 'Invite code',
			translations: { triggerLabel: () => 'Copy' }
		});
		const field = getByRole('textbox', { name: 'Invite code' }) as HTMLInputElement;
		expect(field.value).toBe('7Kq2-Xr9P');
		expect(field.readOnly).toBe(true);
		expect(getByText('Invite code').classList.contains('sr-only')).toBe(false);
	});

	it("keeps a hidden label as the field's name", () => {
		const { getByRole, getByText } = render(Clipboard, {
			value: '7Kq2-Xr9P',
			label: 'Invite code',
			hideLabel: true,
			translations: { triggerLabel: () => 'Copy' }
		});
		expect(getByRole('textbox', { name: 'Invite code' })).toBeTruthy();
		expect(getByText('Invite code').classList.contains('sr-only')).toBe(true);
	});

	it('requires the name of its copy button', () => {
		// @ts-expect-error `translations.triggerLabel` is required: the button shows only an icon.
		const translations: ComponentProps<typeof Clipboard>['translations'] = {};
		expect(translations).toEqual({});
	});
});

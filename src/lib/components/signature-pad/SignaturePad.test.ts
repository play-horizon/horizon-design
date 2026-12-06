/**
 * Tests of `SignaturePad`: the pad is named by `label`, announced as `roleDescription`, and the
 * clear button named by `clearLabel`, rather than by Ark's English defaults; the drawing is hidden
 * from assistive technology and has no title of Ark's (which browsers show as a tooltip); and the
 * clear button is shown, off but focusable, while nothing is drawn or the pad is read-only, and
 * then clears nothing.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import SignaturePad from './SignaturePad.svelte';

describe('SignaturePad', () => {
	it('announces only the strings of its props', () => {
		const { getByRole, getByText, container } = render(SignaturePad, {
			label: 'Signature',
			roleDescription: 'drawing area',
			clearLabel: 'Erase'
		});
		const pad = getByRole('application', { name: 'Signature' });
		expect(pad.getAttribute('aria-roledescription')).toBe('drawing area');
		expect(document.querySelectorAll('[aria-roledescription]')).toHaveLength(1);
		expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
		expect(container.querySelector('svg title')).toBeNull();
		const clear = getByText('Erase');
		expect(clear.tagName).toBe('BUTTON');
		expect(clear.getAttribute('aria-label')).toBe('Erase');
		expect(clear.hidden).toBe(false);
		expect(clear.getAttribute('aria-disabled')).toBe('true');
		expect((clear as HTMLButtonElement).disabled).toBe(false);
		expect(getByText('Signature', { selector: 'label' })).toBeTruthy();
	});

	it('clears a drawn pad', async () => {
		const { getByRole, container } = render(SignaturePad, {
			label: 'Signature',
			roleDescription: 'drawing area',
			clearLabel: 'Clear',
			defaultPaths: ['M 1 1 L 9 9']
		});
		expect(container.querySelectorAll('svg path')).toHaveLength(1);
		const clear = getByRole('button', { name: 'Clear' });
		expect(clear.hasAttribute('aria-disabled')).toBe(false);
		await fireEvent.click(clear);
		expect(container.querySelectorAll('svg path')).toHaveLength(0);
		expect(clear.getAttribute('aria-disabled')).toBe('true');
	});

	it('keeps the drawing of a read-only pad, its clear button off', async () => {
		const { getByRole, container } = render(SignaturePad, {
			label: 'Signature',
			roleDescription: 'drawing area',
			clearLabel: 'Clear',
			readOnly: true,
			defaultPaths: ['M 1 1 L 9 9']
		});
		const clear = getByRole('button', { name: 'Clear' });
		expect(clear.getAttribute('aria-disabled')).toBe('true');
		expect((clear as HTMLButtonElement).disabled).toBe(false);
		await fireEvent.click(clear);
		expect(container.querySelectorAll('svg path')).toHaveLength(1);
	});

	it('keeps the drawing of a disabled pad, its clear button off', async () => {
		const { getByRole, container } = render(SignaturePad, {
			label: 'Signature',
			roleDescription: 'drawing area',
			clearLabel: 'Clear',
			disabled: true,
			defaultPaths: ['M 1 1 L 9 9']
		});
		const clear = getByRole('button', { name: 'Clear' });
		expect(clear.getAttribute('aria-disabled')).toBe('true');
		await fireEvent.click(clear);
		expect(container.querySelectorAll('svg path')).toHaveLength(1);
	});
});

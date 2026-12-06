/**
 * Tests of `DialogClose`: its icon form is named by its `label`, shows it as a tooltip, closes its
 * dialog, and has an id of its own, apart from the dialog's own close button; the types require the
 * label of the icon form and refuse one beside visible content.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import DialogClose from './DialogClose.svelte';
import Fixture from './DialogClose.test.svelte';
import { expectTooltip } from '../../../test/tooltip';

describe('DialogClose', () => {
	it('is named by its label, shows it as a tooltip and closes the dialog', async () => {
		vi.useFakeTimers();
		const { findByRole } = render(Fixture);
		const dialog = await findByRole('dialog', { name: 'Paused' });
		const close = await findByRole('button', { name: 'Close the pause menu' });

		await expectTooltip(close, 'Close the pause menu', 'pointer');

		await fireEvent.click(close);
		await waitFor(() => expect(dialog.dataset.state).toBe('closed'));
	});

	it("has an id of its own, apart from the dialog's close button", async () => {
		vi.useFakeTimers();
		const { findByRole } = render(Fixture, { showClose: true });
		const own = await findByRole('button', { name: 'Close' });
		const close = await findByRole('button', { name: 'Close the pause menu' });
		expect(close.id).not.toBe('');
		expect(close.id).not.toBe(own.id);
		expect(document.querySelectorAll(`[id="${close.id}"]`)).toHaveLength(1);
		await expectTooltip(close, 'Close the pause menu', 'pointer');
	});

	it('requires the label of its icon form, and takes none beside its content', () => {
		const text = createRawSnippet(() => ({ render: () => '<span>Cancel</span>' }));
		// @ts-expect-error Without children it is an icon: `label` names it.
		const icon: ComponentProps<typeof DialogClose> = {};
		expect(icon.label).toBeUndefined();
		// @ts-expect-error Its visible content names it: an icon child takes the icon form instead.
		const both: ComponentProps<typeof DialogClose> = { children: text, label: 'Close' };
		expect(both.label).toBe('Close');
	});
});

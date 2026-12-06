/**
 * Tests of `PopoverClose`: the button is named by its text, never by Ark's English default, and
 * closes its popover; the icon form shows its `label` as a tooltip and has an id of its own, apart
 * from the text form's; the types require the label of the icon form and refuse one beside visible
 * content.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import PopoverClose from './PopoverClose.svelte';
import Fixture from './PopoverClose.test.svelte';
import { expectTooltip } from '../../../test/tooltip';

describe('PopoverClose', () => {
	it('is named by its text and closes the popover', async () => {
		const { findByRole } = render(Fixture);
		const panel = await findByRole('dialog', { name: 'Layer size' });
		const close = await findByRole('button', { name: 'Done' });
		expect(close.hasAttribute('aria-label')).toBe(false);
		await fireEvent.click(close);
		await waitFor(() => expect(panel.dataset.state).toBe('closed'));
	});

	it('shows the label of its icon form as a tooltip', async () => {
		vi.useFakeTimers();
		const { findByRole } = render(Fixture);
		const close = await findByRole('button', { name: 'Close' });
		await expectTooltip(close, 'Close');
	});

	it('gives its icon form an id of its own, apart from the text form', async () => {
		const { findByRole } = render(Fixture);
		const done = await findByRole('button', { name: 'Done' });
		const close = await findByRole('button', { name: 'Close' });
		expect(close.id).not.toBe('');
		expect(close.id).not.toBe(done.id);
		expect(document.querySelectorAll(`[id="${close.id}"]`)).toHaveLength(1);
	});

	it('requires the label of its icon form, and takes none beside its content', () => {
		const text = createRawSnippet(() => ({ render: () => '<span>Done</span>' }));
		// @ts-expect-error Without children it is an icon: `label` names it.
		const icon: ComponentProps<typeof PopoverClose> = {};
		expect(icon.label).toBeUndefined();
		// @ts-expect-error Its visible content names it: an icon child takes the icon form instead.
		const both: ComponentProps<typeof PopoverClose> = { children: text, label: 'Close' };
		expect(both.label).toBe('Close');
	});
});

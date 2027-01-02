/**
 * Tests of the scrims: `pageScrim` says that the page is darkened from the moment a dialog opens to
 * the moment it closes, and until the last of two does; an overlay without a scrim doesn't count; and
 * `Scrim` is in the page only while it is open.
 * @module
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createRawSnippet } from 'svelte';
import { cleanup, render, waitFor } from '@testing-library/svelte';
import { Dialog } from '../dialog';
import { Popover } from '../popover';
import { Sheet } from '../sheet';
import { pageScrim, Scrim } from '.';

afterEach(cleanup);

const text = createRawSnippet(() => ({ render: () => '<p>Text</p>' }));

describe('pageScrim', () => {
	it('is shown while an overlay that darkens the page is open', async () => {
		expect(pageScrim.isShown).toBe(false);
		const dialog = render(Dialog, { title: 'Rename', closeLabel: 'Close', open: false });
		expect(pageScrim.isShown).toBe(false);
		await dialog.rerender({ open: true });
		await waitFor(() => expect(pageScrim.isShown).toBe(true));

		const sheet = render(Sheet, { title: 'Filters', closeLabel: 'Close', open: true });
		await dialog.rerender({ open: false });
		await waitFor(() => expect(dialog.queryByRole('dialog', { name: 'Rename' })).toBeNull());
		expect(pageScrim.isShown).toBe(true);
		sheet.unmount();
		await waitFor(() => expect(pageScrim.isShown).toBe(false));
	});

	it('is not shown for an overlay that darkens nothing', async () => {
		const { findByRole } = render(Popover, {
			label: 'Share',
			trigger: text,
			children: text,
			showClose: false,
			open: true
		});
		await findByRole('dialog', { name: 'Share' });
		expect(pageScrim.isShown).toBe(false);
	});
});

describe('Scrim', () => {
	it('is in the page only while it is open, and is not the page’s own', async () => {
		const { container, rerender } = render(Scrim, { open: false });
		const scrim = () => container.querySelector('[data-slot=scrim]');
		expect(scrim()).toBeNull();
		await rerender({ open: true });
		await waitFor(() => expect(scrim()?.getAttribute('data-state')).toBe('open'));
		expect(pageScrim.isShown).toBe(false);
		await rerender({ open: false });
		await waitFor(() => expect(scrim()).toBeNull());
	});
});

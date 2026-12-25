/**
 * Tests of the open state the app gives a dialog, a sheet or a popover: one it refuses to close stays
 * open, and closes once the app lets it.
 * @module
 */
import type { Component } from 'svelte';
import { tick } from 'svelte';
import { render, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import AlertDialog from '../components/alert-dialog/AlertDialog.svelte';
import Dialog from '../components/dialog/Dialog.svelte';
import Popover from '../components/popover/Popover.svelte';
import Sheet from '../components/sheet/Sheet.svelte';

const named = { title: 'Rename', closeLabel: 'Close' };

const overlays: [string, Component<never>, Record<string, unknown>][] = [
	['Dialog', Dialog as Component<never>, named],
	['Sheet', Sheet as Component<never>, named],
	['Popover', Popover as Component<never>, named],
	[
		'AlertDialog',
		AlertDialog as Component<never>,
		{ title: 'Rename', cancelLabel: 'Close', actionLabel: 'Rename', onAction: () => undefined }
	]
];

describe("an overlay's open state", () => {
	it.each(overlays)('is the one the app keeps: %s', async (_name, overlay, props) => {
		const app = $state({ open: true });
		let canClose = false;
		const onOpenChange = vi.fn();
		const { findByRole, getByRole, getByText } = render(
			overlay as Component<Record<string, unknown>>,
			{
				...props,
				get open() {
					return app.open;
				},
				set open(next: boolean) {
					app.open = next || !canClose;
				},
				onOpenChange
			}
		);
		const user = userEvent.setup();
		const close = await findByRole('button', { name: 'Close' });
		await user.click(close);
		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ open: false }));
		await tick();
		const content = getByText('Rename', { selector: 'h2, [data-part=title]' }).closest(
			'[data-part=content]'
		);
		expect(content?.getAttribute('data-state')).toBe('open');

		canClose = true;
		await user.click(getByRole('button', { name: 'Close' }));
		await waitFor(() => {
			expect(content?.getAttribute('data-state') ?? 'closed').toBe('closed');
		});
		expect(app.open).toBe(false);
	});
});

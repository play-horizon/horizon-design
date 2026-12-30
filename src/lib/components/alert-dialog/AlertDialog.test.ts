/**
 * Tests of `AlertDialog`: Cancel closes it without acting, the confirming button calls `onAction`
 * once and closes it, that button is red unless `actionVariant` is `primary`, without a title
 * `label` names it (and without a description either, it has no header), and an icon trigger is
 * named by its `triggerLabel` (required by the types), shown as a tooltip.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import AlertDialog from './AlertDialog.svelte';
import { expectTooltip } from '../../../test/tooltip';

const trigger = createRawSnippet(() => ({ render: () => '<span>Delete</span>' }));
const icon = createRawSnippet(() => ({ render: () => '<span aria-hidden="true">x</span>' }));

function open(onAction = vi.fn(), onOpenChange = vi.fn()) {
	const view = render(AlertDialog, {
		trigger,
		title: 'Delete this game?',
		cancelLabel: 'Cancel',
		actionLabel: 'Delete game',
		onAction,
		onOpenChange
	});
	return { ...view, onAction, onOpenChange };
}

describe('AlertDialog', () => {
	it('confirms the action once and closes', async () => {
		const { getByRole, onAction, onOpenChange } = open();
		await fireEvent.click(getByRole('button', { name: 'Delete' }));
		const dialog = await waitFor(() => getByRole('alertdialog', { name: 'Delete this game?' }));
		await fireEvent.click(getByRole('button', { name: 'Delete game' }));
		expect(onAction).toHaveBeenCalledOnce();
		await waitFor(() => expect(dialog.dataset.state).toBe('closed'));
		expect(onOpenChange).toHaveBeenLastCalledWith(expect.objectContaining({ open: false }));
	});

	it('cancels without acting', async () => {
		const { getByRole, onAction } = open();
		await fireEvent.click(getByRole('button', { name: 'Delete' }));
		const dialog = await waitFor(() => getByRole('alertdialog'));
		await fireEvent.click(getByRole('button', { name: 'Cancel' }));
		await waitFor(() => expect(dialog.dataset.state).toBe('closed'));
		expect(onAction).not.toHaveBeenCalled();
	});

	it('draws the confirming button red, or primary when asked to', async () => {
		vi.useFakeTimers();
		const props = {
			title: 'Allow Sam to edit?',
			cancelLabel: 'Cancel',
			actionLabel: 'Allow',
			onAction: vi.fn(),
			defaultOpen: true
		};
		const { getByRole, rerender } = render(AlertDialog, props);
		await vi.runAllTimersAsync();
		const action = getByRole('button', { name: 'Allow' });
		expect(action.classList).toContain('bg-danger');
		expect(action.classList).not.toContain('bg-primary');
		await rerender({ ...props, actionVariant: 'primary' });
		expect(action.classList).toContain('bg-primary');
		expect(action.classList).not.toContain('bg-danger');
	});

	it('is named by its label when it has no title', async () => {
		const { getByRole } = render(AlertDialog, {
			trigger,
			label: 'Delete this game',
			description: 'This cannot be undone.',
			cancelLabel: 'Cancel',
			actionLabel: 'Delete game',
			onAction: vi.fn()
		});
		await fireEvent.click(getByRole('button', { name: 'Delete' }));
		const dialog = await waitFor(() => getByRole('alertdialog', { name: 'Delete this game' }));
		expect(dialog.getAttribute('aria-labelledby')).toBeNull();
	});

	it('has no header when its label names it and it has no description', async () => {
		const { getByRole } = render(AlertDialog, {
			trigger,
			label: 'Delete this game',
			cancelLabel: 'Cancel',
			actionLabel: 'Delete game',
			onAction: vi.fn()
		});
		await fireEvent.click(getByRole('button', { name: 'Delete' }));
		const dialog = await waitFor(() => getByRole('alertdialog', { name: 'Delete this game' }));
		expect(dialog.querySelector('[data-slot=alert-dialog-header]')).toBeNull();
		expect(dialog.querySelector('[data-slot=alert-dialog-footer]')).not.toBeNull();
	});

	it('names an icon trigger by its triggerLabel, shown as a tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(AlertDialog, {
			triggerIcon: icon,
			triggerLabel: 'Delete the world',
			title: 'Delete the world?',
			cancelLabel: 'Cancel',
			actionLabel: 'Delete world',
			onAction: vi.fn()
		});
		await expectTooltip(getByRole('button', { name: 'Delete the world' }), 'Delete the world');
	});

	it('requires triggerLabel with an icon trigger, and only then', () => {
		// @ts-expect-error An icon trigger needs `triggerLabel`, its name and tooltip.
		const props: ComponentProps<typeof AlertDialog> = {
			triggerIcon: icon,
			title: 'Delete the world?',
			cancelLabel: 'Cancel',
			actionLabel: 'Delete world',
			onAction: () => {}
		};
		expect(props.triggerLabel).toBeUndefined();
		// @ts-expect-error Visible content names the trigger: `triggerLabel` goes with an icon.
		const labelled: ComponentProps<typeof AlertDialog> = {
			title: 'Delete the world?',
			cancelLabel: 'Cancel',
			actionLabel: 'Delete world',
			onAction: () => {},
			trigger: icon,
			triggerLabel: 'Settings'
		};
		expect(labelled.triggerLabel).toBe('Settings');
	});

	it('requires a title or a label, not both', () => {
		// @ts-expect-error Without a title, `label` names the dialog.
		const unnamed: ComponentProps<typeof AlertDialog> = {
			cancelLabel: 'Cancel',
			actionLabel: 'Delete world',
			onAction: () => {}
		};
		expect(unnamed.label).toBeUndefined();
		// @ts-expect-error The title names the dialog: a label beside it would give it two names.
		const both: ComponentProps<typeof AlertDialog> = {
			cancelLabel: 'Cancel',
			actionLabel: 'Delete world',
			onAction: () => {},
			title: 'Settings',
			label: 'Preferences'
		};
		expect(both.label).toBe('Preferences');
	});
});

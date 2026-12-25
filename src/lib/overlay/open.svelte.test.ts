/**
 * Tests of the open state the app gives an overlay: one it refuses to close stays open, whatever
 * asked for it, and closes once the app lets it, which the app is told once; one the app closes tells it
 * only when it is gone; one whose state the app never gave starts from Ark's `defaultOpen`.
 * @module
 */
import type { Component } from 'svelte';
import { createRawSnippet, tick } from 'svelte';
import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import AlertDialog from '../components/alert-dialog/AlertDialog.svelte';
import Dialog from '../components/dialog/Dialog.svelte';
import Drawer from '../components/drawer/Drawer.svelte';
import FloatingPanel from '../components/floating-panel/FloatingPanel.svelte';
import Popover from '../components/popover/Popover.svelte';
import Sheet from '../components/sheet/Sheet.svelte';

const trigger = createRawSnippet(() => ({ render: () => '<span>Show</span>' }));
const named = { title: 'Rename', closeLabel: 'Close', trigger };

const overlays: [string, Component<never>, Record<string, unknown>][] = [
	['Dialog', Dialog as Component<never>, named],
	['Sheet', Sheet as Component<never>, named],
	['Drawer', Drawer as Component<never>, named],
	['Popover', Popover as Component<never>, named],
	['FloatingPanel', FloatingPanel as Component<never>, { ...named, closeOnEscape: true }],
	[
		'AlertDialog',
		AlertDialog as Component<never>,
		{ title: 'Rename', cancelLabel: 'Close', actionLabel: 'Rename', onAction: () => undefined }
	]
];

type User = ReturnType<typeof userEvent.setup>;

/** The overlay's own element, whatever its role. */
function overlayContent(): HTMLElement | null {
	return screen
		.getByText('Rename', { selector: 'h2, [data-part=title]' })
		.closest('[data-part=content]');
}

/** What asks an open overlay to close. */
const ways: Record<string, (user: User) => Promise<void>> = {
	'its close button': (user) => user.click(screen.getByRole('button', { name: 'Close' })),
	Escape: async (user) => {
		overlayContent()?.focus();
		await user.keyboard('{Escape}');
	},
	// Behind a modal overlay, its trigger is hidden and takes no click.
	'its trigger': (user) => user.click(screen.getByRole('button', { name: 'Show' }))
};

const cases = overlays.flatMap(([name, overlay, props]) =>
	Object.entries(ways)
		.filter(([way]) => way !== 'its trigger' || name === 'Popover' || name === 'FloatingPanel')
		.map(([way, close]) => ({ name, overlay, props, way, close }))
);

describe("an overlay's open state", () => {
	it.each(cases)('is the one the app keeps: $name, by $way', async ({ overlay, props, close }) => {
		const app = $state({ open: true });
		let canClose = false;
		const onOpenChange = vi.fn();
		render(overlay as Component<Record<string, unknown>>, {
			...props,
			get open() {
				return app.open;
			},
			set open(next: boolean) {
				app.open = next || !canClose;
			},
			onOpenChange
		});
		const user = userEvent.setup();
		await screen.findByRole('button', { name: 'Close' });
		const content = overlayContent();
		// Twice: a refusal leaves nothing behind.
		for (const refusals of [1, 2]) {
			await close(user);
			expect(onOpenChange).toHaveBeenCalledTimes(refusals);
			expect(onOpenChange).toHaveBeenLastCalledWith(expect.objectContaining({ open: false }));
			await tick();
			expect(content?.getAttribute('data-state')).toBe('open');
		}

		canClose = true;
		await close(user);
		await waitFor(() => {
			expect(content?.getAttribute('data-state') ?? 'closed').toBe('closed');
		});
		expect(app.open).toBe(false);
		expect(onOpenChange).toHaveBeenCalledTimes(3);
	});

	it.each(overlays)('is not told to the app that closes it: %s', async (_name, overlay, props) => {
		const onOpenChange = vi.fn();
		const onExitComplete = vi.fn();
		const { rerender } = render(overlay as Component<Record<string, unknown>>, {
			...props,
			open: true,
			onOpenChange,
			onExitComplete
		});
		await screen.findByRole('button', { name: 'Close' });
		await rerender({ open: false });
		await waitFor(() => {
			expect(onExitComplete).toHaveBeenCalledOnce();
		});
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it.each(overlays)('starts from defaultOpen when unset: %s', async (_name, overlay, props) => {
		const onOpenChange = vi.fn();
		render(overlay as Component<Record<string, unknown>>, {
			...props,
			defaultOpen: true,
			onOpenChange
		});
		const close = await screen.findByRole('button', { name: 'Close' });
		const content = overlayContent();
		expect(content?.getAttribute('data-state')).toBe('open');
		await userEvent.setup().click(close);
		await waitFor(() => {
			expect(content?.getAttribute('data-state') ?? 'closed').toBe('closed');
		});
		expect(onOpenChange).toHaveBeenCalledOnce();
	});
});

describe('a floating panel its trigger closes', () => {
	/** Shows an open panel, whose app does `closed` once told that it closes, and clicks its trigger. */
	async function closeByTrigger(app: { open: boolean; disabled: boolean }, closed: () => void) {
		render(FloatingPanel as Component<Record<string, unknown>>, {
			...named,
			get open() {
				return app.open;
			},
			set open(next: boolean) {
				app.open = next;
			},
			get disabled() {
				return app.disabled;
			},
			onOpenChange: ({ open }: { open: boolean }) => {
				if (!open) closed();
			}
		});
		await screen.findByRole('button', { name: 'Close' });
		const content = overlayContent();
		await userEvent.setup().click(screen.getByRole('button', { name: 'Show' }));
		return content;
	}

	it('closes, even disabled by the app as it does', async () => {
		const app = $state({ open: true, disabled: false });
		const content = await closeByTrigger(app, () => (app.disabled = true));
		await waitFor(() => {
			expect(content?.getAttribute('data-state') ?? 'closed').toBe('closed');
		});
		expect(app.open).toBe(false);
	});

	it('is open again once the app opens it again', async () => {
		const app = $state({ open: true, disabled: false });
		await closeByTrigger(app, () => void tick().then(() => (app.open = true)));
		await waitFor(() => {
			expect(app.open).toBe(true);
			expect(overlayContent()?.getAttribute('data-state')).toBe('open');
		});
	});
});

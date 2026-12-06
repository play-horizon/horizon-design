/**
 * Tests of `IconButton`: its label, required, is both its accessible name and its tooltip,
 * `disabled` turns it off while it stays focusable, its tooltip shown, and ignores clicks, an id
 * given to it (as another component's part) is the button's, which its tooltip finds it by, and the
 * app's `aria-describedby` joins the tooltip's.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { expectTooltip } from '../../../test/tooltip';
import IconButton from './IconButton.svelte';

const icon = createRawSnippet(() => ({ render: () => '<span aria-hidden="true">x</span>' }));

describe('IconButton', () => {
	it('is named by its label, shows it as a tooltip and runs its action', async () => {
		vi.useFakeTimers();
		const onclick = vi.fn();
		const { getByRole } = render(IconButton, {
			props: { label: 'Delete', onclick, children: icon }
		});
		const button = getByRole('button', { name: 'Delete' });
		expect(button.getAttribute('type')).toBe('button');

		await fireEvent.click(button);
		expect(onclick).toHaveBeenCalledOnce();

		await expectTooltip(button, 'Delete');
	});

	it('stops even a capture-phase handler of the app while disabled, and runs it while on', async () => {
		const onclickcapture = vi.fn();
		const { getByRole, rerender } = render(IconButton, {
			props: { label: 'Delete', disabled: true, onclickcapture, children: icon }
		});
		await fireEvent.click(getByRole('button', { name: 'Delete' }));
		expect(onclickcapture).not.toHaveBeenCalled();
		await rerender({ label: 'Delete', disabled: false, onclickcapture, children: icon });
		await fireEvent.click(getByRole('button', { name: 'Delete' }));
		expect(onclickcapture).toHaveBeenCalledOnce();
	});

	it('requires its label', () => {
		// @ts-expect-error `label` is required: it is the icon's only name.
		const props: ComponentProps<typeof IconButton> = { children: icon };
		expect(props.label).toBeUndefined();
	});

	it('stays focusable when disabled, its tooltip shown, and ignores its action', async () => {
		vi.useFakeTimers();
		const onclick = vi.fn();
		const parentClick = vi.fn();
		const { getByRole } = render(IconButton, {
			props: { label: 'Delete', disabled: true, onclick, children: icon }
		});
		const button = getByRole('button', { name: 'Delete' }) as HTMLButtonElement;
		button.parentElement?.addEventListener('click', parentClick);
		expect(button.disabled).toBe(false);
		expect(button.getAttribute('aria-disabled')).toBe('true');

		await expectTooltip(button, 'Delete');
		expect(document.activeElement).toBe(button);

		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		await user.click(button);
		await user.keyboard('{Enter}');
		await user.keyboard(' ');
		expect(onclick).not.toHaveBeenCalled();
		expect(parentClick).not.toHaveBeenCalled();
	});

	it('keeps the id and the data-slot it is given, and its tooltip finds it by that id', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(IconButton, {
			props: { label: 'Close', id: 'panel-close', 'data-slot': 'panel-close', children: icon }
		});
		const button = getByRole('button', { name: 'Close' });
		expect(button.id).toBe('panel-close');
		expect(button.dataset.slot).toBe('panel-close');

		await expectTooltip(button, 'Close');
	});

	it("joins the app's description to the tooltip's", async () => {
		const { getByRole } = render(IconButton, {
			props: { label: 'Delete', 'aria-describedby': 'delete-hint', children: icon }
		});
		const button = getByRole('button', { name: 'Delete' });
		await userEvent.setup().tab();
		expect(document.activeElement).toBe(button);
		// The app's description, then the tooltip's, which opens on the keyboard focus.
		const [hint, tooltip] = (button.getAttribute('aria-describedby') ?? '').split(' ');
		expect(hint).toBe('delete-hint');
		await waitFor(() =>
			expect(document.getElementById(tooltip)?.textContent?.trim()).toBe('Delete')
		);
	});
});

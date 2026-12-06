/**
 * Tests of `IconToggle`: it is a toggle named by its label, required, whose state binds (or starts
 * from `defaultPressed`), and its tooltip shows the label, on the kit's tooltip layer; `disabled`
 * turns it off while it stays focusable, its tooltip shown; and the app's attributes and handlers
 * reach its button without breaking the tooltip.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import IconToggle from './IconToggle.svelte';
import { expectTooltip } from '../../../test/tooltip';

const children = createRawSnippet(() => ({ render: () => '<span aria-hidden="true">B</span>' }));

describe('IconToggle', () => {
	it('is named by its label and toggles its bound state', async () => {
		const bound = $state({ pressed: false });
		const onPressedChange = vi.fn();
		const { getByRole } = render(IconToggle, {
			props: {
				label: 'Bold',
				children,
				onPressedChange,
				get pressed() {
					return bound.pressed;
				},
				set pressed(next: boolean) {
					bound.pressed = next;
				}
			}
		});
		const toggle = getByRole('button', { name: 'Bold' });
		expect(toggle.getAttribute('aria-pressed')).toBe('false');
		expect(toggle.dataset.slot).toBe('icon-toggle');

		await fireEvent.click(toggle);
		expect(bound.pressed).toBe(true);
		expect(onPressedChange).toHaveBeenLastCalledWith(true);
		expect(toggle.getAttribute('aria-pressed')).toBe('true');
		expect(toggle.getAttribute('data-state')).toBe('on');

		await fireEvent.click(toggle);
		expect(bound.pressed).toBe(false);
		expect(toggle.getAttribute('aria-pressed')).toBe('false');
	});

	it('starts from defaultPressed when no state is bound', async () => {
		const { getByRole } = render(IconToggle, {
			props: { label: 'Bold', children, defaultPressed: true }
		});
		const toggle = getByRole('button', { name: 'Bold' });
		expect(toggle.getAttribute('aria-pressed')).toBe('true');
		await fireEvent.click(toggle);
		expect(toggle.getAttribute('aria-pressed')).toBe('false');
	});

	it('requires its label', () => {
		// @ts-expect-error `label` is required: it is the icon's only name.
		const props: ComponentProps<typeof IconToggle> = { children };
		expect(props.label).toBeUndefined();
	});

	it('shows its label in a tooltip on the layer of every tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(IconToggle, { props: { label: 'Italic', children } });
		const toggle = getByRole('button', { name: 'Italic' });
		await expectTooltip(toggle, 'Italic');
		const tooltip = document.getElementById(toggle.getAttribute('aria-describedby') ?? '');
		expect(tooltip?.getAttribute('data-slot')).toBe('tooltip-content');
	});

	it('stays focusable when disabled, its tooltip shown, and keeps its state', async () => {
		vi.useFakeTimers();
		const onPressedChange = vi.fn();
		const onclick = vi.fn();
		const { getByRole } = render(IconToggle, {
			props: { label: 'Bold', disabled: true, pressed: true, onPressedChange, onclick, children }
		});
		const toggle = getByRole('button', { name: 'Bold' }) as HTMLButtonElement;
		expect(toggle.disabled).toBe(false);
		expect(toggle.getAttribute('aria-disabled')).toBe('true');

		await expectTooltip(toggle, 'Bold');
		expect(document.activeElement).toBe(toggle);

		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		await user.click(toggle);
		await user.keyboard(' ');
		await user.keyboard('{Enter}');
		expect(onPressedChange).not.toHaveBeenCalled();
		expect(onclick).not.toHaveBeenCalled();
		expect(toggle.getAttribute('aria-pressed')).toBe('true');
	});

	it("gives the app's attributes and handlers to its button, keeping its tooltip", async () => {
		vi.useFakeTimers();
		const onfocus = vi.fn();
		const onclick = vi.fn();
		const { getByRole } = render(IconToggle, {
			props: {
				label: 'Bold',
				id: 'bold-toggle',
				'aria-controls': 'editor',
				'aria-describedby': 'bold-hint',
				onfocus,
				onclick,
				children
			}
		});
		const toggle = getByRole('button', { name: 'Bold' });
		expect(toggle.id).toBe('bold-toggle');
		expect(toggle.getAttribute('aria-controls')).toBe('editor');

		await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).tab();
		expect(document.activeElement).toBe(toggle);
		expect(onfocus).toHaveBeenCalledOnce();
		// The app's description, then the tooltip's, which opens on the keyboard focus.
		const [hint, tooltip] = (toggle.getAttribute('aria-describedby') ?? '').split(' ');
		expect(hint).toBe('bold-hint');
		await vi.advanceTimersByTimeAsync(0);
		expect(document.getElementById(tooltip)?.textContent?.trim()).toBe('Bold');

		await fireEvent.click(toggle);
		expect(onclick).toHaveBeenCalledOnce();
		expect(toggle.getAttribute('aria-pressed')).toBe('true');
	});
});

/**
 * Tests of `Toggle`: pressing it updates the bound state alongside an `onPressedChange` callback,
 * Ark's `defaultPressed` sets the first state when none is bound, a pressed toggle takes the tint,
 * and a toggle inside a `Tooltip` shows it and keeps its pressed look and its `data-slot`.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import Toggle from './Toggle.svelte';
import ToggleInTooltip from './Toggle.test.svelte';
import { tooltipOpenDelay } from '../../../test/tooltip';

const children = createRawSnippet(() => ({ render: () => '<span>Online only</span>' }));

describe('Toggle', () => {
	it('updates the bound state and calls onPressedChange', async () => {
		const bound = $state({ pressed: false });
		const onPressedChange = vi.fn();
		const { getByRole } = render(Toggle, {
			props: {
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
		const toggle = getByRole('button', { name: 'Online only' });

		await fireEvent.click(toggle);
		expect(bound.pressed).toBe(true);
		expect(onPressedChange).toHaveBeenLastCalledWith(true);
		expect(toggle.getAttribute('aria-pressed')).toBe('true');
	});

	it('starts from defaultPressed when no state is bound', async () => {
		const { getByRole } = render(Toggle, { props: { children, defaultPressed: true } });
		const toggle = getByRole('button', { name: 'Online only' });
		expect(toggle.getAttribute('aria-pressed')).toBe('true');
		await fireEvent.click(toggle);
		expect(toggle.getAttribute('aria-pressed')).toBe('false');
	});

	it("takes Button's tint when pressed, its border in the full colour under the pointer", () => {
		const { getByRole } = render(Toggle, { props: { children, variant: 'ghost' } });
		const classes = getByRole('button', { name: 'Online only' }).classList;
		expect(classes).toContain('data-[state=on]:bg-primary-subtle');
		expect(classes).toContain('data-[state=on]:text-primary-strong');
		expect(classes).toContain('data-[state=on]:hover:border-primary-strong');
		expect(classes).toContain('data-[state=on]:hover:bg-primary-subtle');
	});

	it('shows its tooltip and keeps its pressed look inside a Tooltip', async () => {
		vi.useFakeTimers();
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const { getByRole } = render(ToggleInTooltip);
		const toggle = getByRole('button', { name: 'Online only' });
		expect(toggle.dataset.slot).toBe('toggle');
		await user.hover(toggle);
		await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
		expect(getByRole('tooltip').textContent?.trim()).toBe(
			'Shows only the games with players online'
		);

		await user.click(toggle);
		expect(toggle.getAttribute('aria-pressed')).toBe('true');
		// The pressed look is drawn from Ark's state, which the Tooltip around it leaves alone.
		expect(toggle.getAttribute('data-state')).toBe('on');
	});
});

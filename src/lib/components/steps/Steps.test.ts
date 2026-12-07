/**
 * Tests of `Steps`: the step triggers follow the tabs pattern (only the current one is a Tab stop,
 * or the last once every step is done, the arrow keys, Home and End move between them), a linear
 * flow disables every trigger but the current one, back and next are turned off at the ends while
 * they keep the focus, and below the `sm` breakpoint, where only the current step shows its title,
 * the others show theirs as tooltips; the types refuse an orientation, as the steps are always a
 * row, and one passed all the same doesn't reach Ark.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'svelte';
import { createRawSnippet } from 'svelte';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { setMedia } from '../../../test/setup';
import Steps from './Steps.svelte';
import RightToLeftSteps from './Steps.test.svelte';

const content = createRawSnippet(() => ({ render: () => '<p>Step content</p>' }));

const steps = ['Account', 'Profile', 'Review'].map((title) => ({
	id: title.toLowerCase(),
	title,
	content
}));

function triggers(container: HTMLElement): HTMLElement[] {
	return Array.from(container.querySelectorAll<HTMLElement>('[data-slot=steps-trigger]'));
}

describe('Steps', () => {
	it('makes only the current trigger a Tab stop', () => {
		const { container } = render(Steps, {
			steps,
			defaultStep: 1,
			previousLabel: 'Back',
			nextLabel: 'Next'
		});
		expect(triggers(container).map((trigger) => trigger.tabIndex)).toEqual([-1, 0, -1]);
	});

	it('makes the last trigger the Tab stop once every step is done', () => {
		const { container } = render(Steps, {
			steps,
			defaultStep: 3,
			previousLabel: 'Back',
			nextLabel: 'Next'
		});
		expect(triggers(container).map((trigger) => trigger.tabIndex)).toEqual([-1, -1, 0]);
	});

	it('moves the focus between the triggers with the arrow keys, Home and End', async () => {
		const { container } = render(Steps, { steps, previousLabel: 'Back', nextLabel: 'Next' });
		const [account, profile, review] = triggers(container);
		account!.focus();
		await fireEvent.keyDown(account!, { key: 'ArrowRight' });
		expect(document.activeElement).toBe(profile);
		await fireEvent.keyDown(profile!, { key: 'End' });
		expect(document.activeElement).toBe(review);
		await fireEvent.keyDown(review!, { key: 'ArrowRight' });
		expect(document.activeElement).toBe(account);
		await fireEvent.keyDown(account!, { key: 'ArrowLeft' });
		expect(document.activeElement).toBe(review);
		await fireEvent.keyDown(review!, { key: 'Home' });
		expect(document.activeElement).toBe(account);
	});

	it('mirrors the arrow keys right to left', async () => {
		const { container } = render(RightToLeftSteps);
		const [account, profile] = triggers(container);
		account!.focus();
		await fireEvent.keyDown(account!, { key: 'ArrowLeft' });
		expect(document.activeElement).toBe(profile);
	});

	it('goes to a step from its trigger in a free flow', async () => {
		const { container } = render(Steps, { steps, previousLabel: 'Back', nextLabel: 'Next' });
		const review = triggers(container)[2]!;
		expect(review.hasAttribute('aria-disabled')).toBe(false);
		await fireEvent.click(review);
		expect(review.getAttribute('aria-selected')).toBe('true');
	});

	it('disables every trigger but the current one in a linear flow', async () => {
		const { container, getByRole } = render(Steps, {
			steps,
			linear: true,
			previousLabel: 'Back',
			nextLabel: 'Next'
		});
		const disabled = () =>
			triggers(container).map((trigger) => trigger.getAttribute('aria-disabled'));
		expect(disabled()).toEqual([null, 'true', 'true']);
		await fireEvent.click(triggers(container)[2]!);
		expect(triggers(container)[2]!.getAttribute('aria-selected')).toBe('false');
		await fireEvent.click(getByRole('button', { name: 'Next' }));
		expect(disabled()).toEqual(['true', null, 'true']);
	});

	it('turns back off on the first step and next off once every step is done', async () => {
		const first = render(Steps, { steps, previousLabel: 'Back', nextLabel: 'Next' });
		const back = first.getByRole('button', { name: 'Back' });
		expect(back.getAttribute('aria-disabled')).toBe('true');
		expect(back.hasAttribute('disabled')).toBe(false);
		expect(first.getByRole('button', { name: 'Next' }).hasAttribute('aria-disabled')).toBe(false);
		first.unmount();
		const onStepChange = vi.fn();
		const last = render(Steps, {
			steps,
			defaultStep: 2,
			onStepChange,
			previousLabel: 'Back',
			nextLabel: 'Next'
		});
		const next = last.getByRole('button', { name: 'Next' });
		next.focus();
		await fireEvent.click(next);
		expect(onStepChange).toHaveBeenLastCalledWith(expect.objectContaining({ step: 3 }));
		// Every step done, it is off: it keeps the focus and refuses the next press.
		expect(next.getAttribute('aria-disabled')).toBe('true');
		expect(next.hasAttribute('disabled')).toBe(false);
		expect(document.activeElement).toBe(next);
		await fireEvent.click(next);
		expect(onStepChange).toHaveBeenCalledTimes(1);
	});

	it("shows a step's title as its tooltip below the sm breakpoint only", async () => {
		const user = userEvent.setup();
		const narrow = render(Steps, { steps, previousLabel: 'Back', nextLabel: 'Next' });
		await user.tab();
		await user.keyboard('{ArrowRight}');
		const profile = triggers(narrow.container)[1]!;
		expect(document.activeElement).toBe(profile);
		await waitFor(() => {
			const id = profile.getAttribute('aria-describedby');
			expect(id && document.getElementById(id)?.textContent?.trim()).toBe('Profile');
		});
		narrow.unmount();

		setMedia('(min-width: 40rem)', true);
		const wide = render(Steps, { steps, previousLabel: 'Back', nextLabel: 'Next' });
		await user.tab();
		await user.keyboard('{ArrowRight}');
		const wideProfile = triggers(wide.container)[1]!;
		expect(document.activeElement).toBe(wideProfile);
		// Ark opens a tooltip on keyboard focus at once: the shown title's stays closed.
		expect(wideProfile.hasAttribute('aria-describedby')).toBe(false);
		expect(wide.queryByRole('tooltip', { hidden: true })).toBeNull();
	});

	it('shows no tooltip on the current step, whose title shows', async () => {
		const user = userEvent.setup();
		const { container, queryByRole } = render(Steps, {
			steps,
			previousLabel: 'Back',
			nextLabel: 'Next'
		});
		await user.tab();
		const account = triggers(container)[0]!;
		expect(document.activeElement).toBe(account);
		expect(account.hasAttribute('aria-describedby')).toBe(false);
		expect(queryByRole('tooltip', { hidden: true })).toBeNull();
	});

	it("requires each step's title, its number's tooltip on a phone", () => {
		const props: ComponentProps<typeof Steps> = {
			// @ts-expect-error A step needs `title`: on a phone, its number shows nothing else.
			steps: [{ id: 'account', content }],
			previousLabel: 'Back',
			nextLabel: 'Next'
		};
		expect(props.steps).toHaveLength(1);
	});

	it('refuses an orientation: the steps are always a row', () => {
		const props: ComponentProps<typeof Steps> = {
			steps: [],
			previousLabel: 'Back',
			nextLabel: 'Next',
			// @ts-expect-error The kit draws a row, which Left and Right move along.
			orientation: 'vertical'
		};
		expect(props.orientation).toBe('vertical');
		// One passed all the same, from untyped code, doesn't reach Ark.
		const { container } = render(Steps, props);
		const root = container.querySelector<HTMLElement>('[data-slot=steps]');
		expect(root?.dataset.orientation).toBe('horizontal');
	});
});

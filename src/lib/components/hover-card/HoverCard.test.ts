/**
 * Tests of `HoverCard`: an icon trigger is named by its `triggerLabel` (required by the types),
 * shown as a tooltip, and keeps the id the card and the tooltip find it by; the app's own trigger
 * (`asTrigger`) stays what it is, a link here, with no tooltip and the id the app gives it, and
 * opens the card on hover after `openDelay` and on keyboard focus after `focusOpenDelay`, never on
 * a focus `:focus-visible` doesn't match; the types keep `asTrigger` apart from the button's own
 * props. Every delay runs on the fake clock.
 * @module
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import HoverCard from './HoverCard.svelte';
import Fixture from './HoverCard.test.svelte';
import { expectTooltip } from '../../../test/tooltip';

afterEach(() => {
	vi.restoreAllMocks();
});

const icon = createRawSnippet(() => ({ render: () => '<span aria-hidden="true">i</span>' }));

describe('HoverCard', () => {
	it('names an icon trigger by its triggerLabel, shown as a tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(HoverCard, {
			triggerIcon: icon,
			triggerLabel: 'About the studio',
			ids: { content: 'studio-card' }
		});
		const trigger = getByRole('button', { name: 'About the studio' });
		expect(trigger.dataset.scope).toBe('hover-card');
		await expectTooltip(trigger, 'About the studio');
	});

	it("gives the kit's button its own id, shared with its tooltip, whatever ids.trigger says", async () => {
		vi.useFakeTimers();
		const { getByRole } = render(HoverCard, {
			triggerIcon: icon,
			triggerLabel: 'About the studio',
			ids: { trigger: 'studio-trigger', content: 'studio-card' }
		});
		const trigger = getByRole('button', { name: 'About the studio' });
		expect(trigger.id).not.toBe('studio-trigger');
		await expectTooltip(trigger, 'About the studio');
		await vi.advanceTimersByTimeAsync(600);
		expect(document.getElementById('studio-card')?.dataset.state).toBe('open');
	});

	it('requires triggerLabel with an icon trigger, and only then', () => {
		// @ts-expect-error An icon trigger needs `triggerLabel`, its name and tooltip.
		const props: ComponentProps<typeof HoverCard> = { triggerIcon: icon };
		expect(props.triggerLabel).toBeUndefined();
		// @ts-expect-error Visible content names the trigger: `triggerLabel` goes with an icon.
		const labelled: ComponentProps<typeof HoverCard> = {
			trigger: icon,
			triggerLabel: 'Settings'
		};
		expect(labelled.triggerLabel).toBe('Settings');
	});

	it("keeps the app's link as the trigger, with no tooltip", () => {
		const { getByRole } = render(Fixture);
		const link = getByRole('link', { name: 'Skyline Rush' });
		expect(link.getAttribute('href')).toBe('/titles/27205');
		expect(link.dataset.scope).toBe('hover-card');
		expect(link.dataset.slot).toBe('hover-card-trigger');
		expect(link.hasAttribute('aria-describedby')).toBe(false);
		expect(link.hasAttribute('type')).toBe(false);
		expect(document.querySelectorAll('button')).toHaveLength(1);
	});

	it("gives the app's element the id of ids.trigger, over its own", () => {
		const { getByRole } = render(Fixture, { linkId: 'own', ids: { trigger: 'row-1-title-1' } });
		expect(getByRole('link', { name: 'Skyline Rush' }).id).toBe('row-1-title-1');
	});

	it("leaves the app's element its own id, or none, without ids.trigger", async () => {
		vi.useFakeTimers();
		const { getByRole, unmount } = render(Fixture, { linkId: 'row-1-title-1' });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const link = getByRole('link', { name: 'Skyline Rush' });
		expect(link.id).toBe('row-1-title-1');
		// Ark finds it all the same, as the card's only trigger.
		await user.hover(link);
		await vi.advanceTimersByTimeAsync(600);
		expect(document.getElementById('preview')?.dataset.state).toBe('open');
		unmount();
		render(Fixture);
		expect(getByRole('link', { name: 'Skyline Rush' }).hasAttribute('id')).toBe(false);
	});

	it('opens on keyboard focus after focusOpenDelay, and under the pointer after openDelay', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Fixture, { openDelay: 700, focusOpenDelay: 1200 });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const link = getByRole('link', { name: 'Skyline Rush' });
		await user.tab();
		expect(document.activeElement).toBe(link);
		await vi.advanceTimersByTimeAsync(1199);
		expect(link.dataset.state).toBe('closed');
		await vi.advanceTimersByTimeAsync(1);
		expect(link.dataset.state).toBe('open');
		// The keyboard's focus leaving the link closes the card at once.
		await user.tab();
		expect(link.dataset.state).toBe('closed');

		await user.hover(link);
		await vi.advanceTimersByTimeAsync(699);
		expect(link.dataset.state).toBe('closed');
		await vi.advanceTimersByTimeAsync(1);
		expect(link.dataset.state).toBe('open');
	});

	it('opens on keyboard focus after openDelay when focusOpenDelay is unset', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Fixture, { openDelay: 700 });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const link = getByRole('link', { name: 'Skyline Rush' });
		await user.tab();
		await vi.advanceTimersByTimeAsync(699);
		expect(link.dataset.state).toBe('closed');
		await vi.advanceTimersByTimeAsync(1);
		expect(link.dataset.state).toBe('open');
	});

	it("doesn't open on a focus :focus-visible doesn't match, such as a click's", async () => {
		vi.useFakeTimers();
		// jsdom matches `:focus-visible` on every focus: this focus is a click's, as a browser sees it.
		const matches = Element.prototype.matches;
		vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
			this: Element,
			selectors: string
		) {
			return selectors === ':focus-visible' ? false : matches.call(this, selectors);
		});
		const { getByRole } = render(Fixture);
		const link = getByRole('link', { name: 'Skyline Rush' });
		link.focus();
		expect(document.activeElement).toBe(link);
		await vi.advanceTimersByTimeAsync(5000);
		expect(link.dataset.state).toBe('closed');
		expect(document.getElementById('preview')?.dataset.state).toBe('closed');
	});

	it('opens the card on keyboard focus of the link, after its delay, and closes it on blur', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Fixture);
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const link = getByRole('link', { name: 'Skyline Rush' });
		await user.tab();
		expect(document.activeElement).toBe(link);
		// Ark's default open delay is 600 ms: shut just before it, open at it.
		await vi.advanceTimersByTimeAsync(599);
		expect(link.dataset.state).toBe('closed');
		await vi.advanceTimersByTimeAsync(1);
		expect(link.dataset.state).toBe('open');
		expect(document.getElementById('preview')?.dataset.state).toBe('open');
		expect(document.querySelector('[role=tooltip]')).toBeNull();
		// Leaving it closes the card at once: Ark's close delay is the pointer's.
		await user.tab();
		expect(link.dataset.state).toBe('closed');
	});

	it('opens the card while the pointer rests on the link', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Fixture);
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const link = getByRole('link', { name: 'Skyline Rush' });
		await user.hover(link);
		await vi.advanceTimersByTimeAsync(600);
		expect(link.dataset.state).toBe('open');
		expect(document.getElementById('preview')?.dataset.state).toBe('open');
	});

	it('takes asTrigger alone, without the button trigger props', () => {
		const link = createRawSnippet(() => ({ render: () => '<a href="/">Home</a>' }));
		const props: ComponentProps<typeof HoverCard> = { asTrigger: link };
		expect(props.asTrigger).toBe(link);
		// @ts-expect-error The app's element is the trigger: no button content beside it.
		const withContent: ComponentProps<typeof HoverCard> = { asTrigger: link, trigger: icon };
		expect(withContent.trigger).toBe(icon);
		// @ts-expect-error The app's element takes its own classes: no trigger button to style.
		const styled: ComponentProps<typeof HoverCard> = { asTrigger: link, triggerClass: 'p-2' };
		expect(styled.triggerClass).toBe('p-2');
	});
});

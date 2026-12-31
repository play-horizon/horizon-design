/**
 * Tests of `Tooltip`: its own trigger is a button, and an app's trigger receives the trigger props,
 * but the tooltip's `data-scope`, `data-part` and `data-state`, so its element keeps its own, and
 * `triggerId` sets the trigger's id; `content` is required; Escape closes a tooltip the keyboard
 * opened, and a context menu any tooltip; the app's `positioning` merges over the kit's (its `placement` wins, the tooltip still
 * hides while its trigger is out of sight). The tooltip itself mounts only once the pointer (not a
 * touch) rests on the trigger, which opens it once the open delay from the pointer's entry has
 * passed, or once `open` is set, and stays once `open` no longer is.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import Tooltip from './Tooltip.svelte';
import { tooltipPositioning } from './tooltip-behaviour.svelte.js';

describe('Tooltip', () => {
	it('renders its trigger as a focusable button', () => {
		const children = createRawSnippet(() => ({ render: () => '<span>Help</span>' }));
		const { getByRole } = render(Tooltip, { content: 'More about this', children });
		const trigger = getByRole('button', { name: 'Help' });
		expect(trigger.getAttribute('type')).toBe('button');
		expect(trigger.dataset.part).toBe('trigger');
	});

	it("spreads the trigger props onto the app's own element", () => {
		const trigger = createRawSnippet((props: () => HTMLAttributes<HTMLElement>) => ({
			render: () => `<button aria-label="Settings" id="${String(props().id)}"></button>`
		}));
		const { getByRole } = render(Tooltip, { content: 'Settings', trigger });
		expect(getByRole('button', { name: 'Settings' }).id).toMatch(/^tooltip:.+:trigger$/);
	});

	it("leaves the app's element its own part attributes, and takes its id", () => {
		let received: HTMLAttributes<HTMLElement> = {};
		const trigger = createRawSnippet((props: () => HTMLAttributes<HTMLElement>) => {
			received = props();
			return { render: () => '<button aria-label="Bold" data-state="on"></button>' };
		});
		render(Tooltip, { content: 'Bold', trigger, triggerId: 'toolbar-bold' });
		for (const name of ['data-scope', 'data-part', 'data-state'])
			expect(name in received).toBe(false);
		expect(received.id).toBe('toolbar-bold');
	});

	it('mounts the tooltip once the pointer rests on its trigger, not on a touch', async () => {
		vi.useFakeTimers();
		const children = createRawSnippet(() => ({ render: () => '<span>Help</span>' }));
		const { getByRole } = render(Tooltip, { content: 'More about this', children });
		const trigger = getByRole('button', { name: 'Help' });
		const content = () => document.querySelector('[data-scope=tooltip][data-part=content]');
		await fireEvent.pointerEnter(trigger, { pointerType: 'touch' });
		await vi.advanceTimersByTimeAsync(1000);
		expect(content()).toBeNull();

		await fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
		await vi.advanceTimersByTimeAsync(199);
		expect(content()?.getAttribute('data-state')).toBe('closed');
		expect(trigger.hasAttribute('aria-describedby')).toBe(false);
		// The open delay counts from the pointer's entry, not from the tooltip's mounting.
		await vi.advanceTimersByTimeAsync(1);
		expect(content()?.getAttribute('data-state')).toBe('open');
		expect(trigger.getAttribute('aria-describedby')).toBe(content()?.id);
	});

	it.each([
		['before its code has loaded', 0, false],
		['before it shows', 100, false],
		['while it shows', 200, true]
	])('leaves its place to a context menu opened %s', async (_, delay, isShown) => {
		vi.useFakeTimers();
		const children = createRawSnippet(() => ({ render: () => '<span>Help</span>' }));
		const { getByRole } = render(Tooltip, { content: 'More about this', children });
		const trigger = getByRole('button', { name: 'Help' });
		await fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
		if (delay > 0) await vi.advanceTimersByTimeAsync(delay);
		expect(trigger.hasAttribute('aria-describedby')).toBe(isShown);
		await fireEvent.contextMenu(trigger);
		// On its way to the menu.
		await fireEvent.pointerMove(trigger, { pointerType: 'mouse' });
		await vi.advanceTimersByTimeAsync(1000);
		expect(trigger.hasAttribute('aria-describedby')).toBe(false);

		await fireEvent.pointerLeave(trigger);
		await fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
		await fireEvent.pointerMove(trigger, { pointerType: 'mouse' });
		await vi.advanceTimersByTimeAsync(1000);
		expect(trigger.hasAttribute('aria-describedby')).toBe(true);
	});

	it('shows at once a tooltip open from the start', async () => {
		vi.useFakeTimers();
		const children = createRawSnippet(() => ({ render: () => '<span>Help</span>' }));
		const { getByRole } = render(Tooltip, { content: 'More about this', children, open: true });
		await vi.advanceTimersByTimeAsync(0);
		expect(getByRole('tooltip').textContent?.trim()).toBe('More about this');
	});

	it('keeps the tooltip `open` has shown once it no longer shows it, the pointer opening it again', async () => {
		vi.useFakeTimers();
		const children = createRawSnippet(() => ({ render: () => '<span>Help</span>' }));
		const { getByRole, rerender } = render(Tooltip, {
			content: 'More about this',
			children,
			open: true
		});
		await vi.advanceTimersByTimeAsync(0);
		await rerender({ content: 'More about this', children, open: undefined });
		await vi.runAllTimersAsync();
		expect(getByRole('tooltip', { hidden: true }).dataset.state).toBe('closed');
		await fireEvent.pointerMove(getByRole('button', { name: 'Help' }), { pointerType: 'mouse' });
		await vi.advanceTimersByTimeAsync(200);
		expect(getByRole('tooltip').dataset.state).toBe('open');
	});

	it("takes the trigger's id from Ark's ids, as a string or a function", () => {
		for (const trigger of ['help-button', () => 'help-button']) {
			const children = createRawSnippet(() => ({ render: () => '<span>Help</span>' }));
			const { getByRole, unmount } = render(Tooltip, {
				content: 'More about this',
				children,
				ids: { trigger }
			});
			expect(getByRole('button', { name: 'Help' }).id).toBe('help-button');
			unmount();
		}
	});

	it('requires its content', () => {
		const children = createRawSnippet(() => ({ render: () => '<span>Help</span>' }));
		// @ts-expect-error `content` is required: a tooltip always says something.
		const props: ComponentProps<typeof Tooltip> = { children };
		expect(props.content).toBeUndefined();
	});

	it('closes on Escape a tooltip the keyboard opened', async () => {
		vi.useFakeTimers();
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const children = createRawSnippet(() => ({ render: () => '<span>Help</span>' }));
		const { getByRole, queryByRole } = render(Tooltip, { content: 'More about this', children });
		await user.tab();
		await vi.advanceTimersByTimeAsync(0);
		expect(getByRole('tooltip').textContent?.trim()).toBe('More about this');
		await user.keyboard('{Escape}');
		await vi.runAllTimersAsync();
		expect(queryByRole('tooltip')).toBeNull();
		expect(document.activeElement).toBe(getByRole('button', { name: 'Help' }));
	});

	it("shows the tooltip on the app's side, over the kit's positioning", async () => {
		vi.useFakeTimers();
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const children = createRawSnippet(() => ({ render: () => '<span>Help</span>' }));
		const { getByRole } = render(Tooltip, {
			content: 'More about this',
			children,
			positioning: { gutter: 4 }
		});
		await user.tab();
		await vi.advanceTimersByTimeAsync(0);
		// Without a side of its own, the app's options keep the kit's: above the trigger.
		expect(getByRole('tooltip').dataset.placement).toBe('top');
	});

	it("merges the app's positioning over the kit's, the app's side winning", () => {
		const page = () => document;
		expect(tooltipPositioning('top', { placement: 'bottom', gutter: 4 }, page)).toMatchObject({
			placement: 'bottom',
			hideWhenDetached: true,
			gutter: 4
		});
		expect(tooltipPositioning('right', undefined, page)).toMatchObject({
			placement: 'right',
			hideWhenDetached: true
		});
	});
});

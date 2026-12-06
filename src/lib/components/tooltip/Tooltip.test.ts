/**
 * Tests of `Tooltip`: its own trigger is a button, and an app's trigger receives the trigger props,
 * but the tooltip's `data-scope`, `data-part` and `data-state`, so its element keeps its own, and
 * `triggerId` sets the trigger's id; `content` is required; Escape closes a tooltip the keyboard
 * opened; the app's `positioning` merges over the kit's (its `placement` wins, the tooltip still
 * hides while its trigger is out of sight).
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { render } from '@testing-library/svelte';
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
		expect(tooltipPositioning('top', { placement: 'bottom', gutter: 4 })).toEqual({
			placement: 'bottom',
			hideWhenDetached: true,
			gutter: 4
		});
		expect(tooltipPositioning('right')).toEqual({ placement: 'right', hideWhenDetached: true });
	});
});

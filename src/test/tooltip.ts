/**
 * Test helper for tooltips: moves the keyboard focus to a trigger (Ark opens a tooltip on keyboard
 * focus, not on a programmatic one), or hovers it when it isn't in the tab order (such as a field's
 * open button), and checks the tooltip that describes it. It runs on the test's fake clock
 * (`vi.useFakeTimers()`), which it moves past the tooltip's open delay, so it never waits for real
 * time.
 * @module
 */
import { expect, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { tooltipOpenDelay } from '#lib/components/tooltip/tooltip-behaviour.svelte.js';

export { tooltipOpenDelay };

/**
 * Tabs to `trigger` (or hovers it, when it isn't in the tab order or `by` says `pointer`, as inside
 * an open dialog, whose focus trap jsdom can't tab through), moves the clock past the tooltip's
 * open delay, and checks the tooltip it is described by shows `text`. Fake timers must be on: the
 * clock is advanced, never waited for.
 */
export async function expectTooltip(
	trigger: HTMLElement,
	text: string,
	by: 'keyboard' | 'pointer' = 'keyboard'
): Promise<void> {
	const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
	if (by === 'pointer' || trigger.tabIndex < 0) {
		await user.hover(trigger);
	} else {
		for (let step = 0; step < 50 && document.activeElement !== trigger; step++) await user.tab();
		expect(document.activeElement).toBe(trigger);
	}
	// A tooltip opens at once on keyboard focus, and under the pointer once its open delay ends.
	await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
	const id = trigger.getAttribute('aria-describedby');
	expect(id && document.getElementById(id)?.textContent?.trim()).toBe(text);
}

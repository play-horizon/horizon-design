/**
 * Tests of `ThemeSwitch`: its labelled buttons, whose names its types require, the pressed mode,
 * choosing a theme (the highlight moves at once and the theme follows once it has slid, or at once
 * under reduced motion), and a mode chosen from the keyboard closing its tooltip.
 * @module
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { expectTooltip } from '../../../test/tooltip';
import ThemeSwitch from './ThemeSwitch.svelte';
import { theme } from '#lib/theme.svelte.js';
import { setMedia } from '../../../test/setup';

const labels = { group: 'Theme', system: 'System', dark: 'Dark', light: 'Light' };

/**
 * Fakes `setTimeout`, on which the theme follows the highlight's slide (and the tests' crossfade
 * ends), so a test moves the clock itself; `afterEach` puts the real one back.
 */
function fakeTimers() {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
}

afterEach(async () => {
	vi.useRealTimers();
	await theme.set('system');
	localStorage.clear();
});

describe('ThemeSwitch', () => {
	it('presses the chosen mode and applies the theme', async () => {
		fakeTimers();
		const { getByRole } = render(ThemeSwitch, { labels });
		expect(getByRole('group', { name: 'Theme' })).toBeTruthy();
		expect(getByRole('button', { name: 'System' }).getAttribute('aria-pressed')).toBe('true');

		await fireEvent.click(getByRole('button', { name: 'Light' }));
		// The highlight moves at once; the theme follows once it has slid.
		expect(getByRole('button', { name: 'Light' }).getAttribute('aria-pressed')).toBe('true');
		expect(getByRole('button', { name: 'System' }).getAttribute('aria-pressed')).toBe('false');
		await vi.advanceTimersByTimeAsync(199);
		expect(document.documentElement.dataset.theme).not.toBe('light');
		// The slide lasts 200 ms.
		await vi.advanceTimersByTimeAsync(1);
		expect(document.documentElement.dataset.theme).toBe('light');
		expect(theme.mode).toBe('light');
		expect(getByRole('group').querySelector('[data-slot="theme-switch-indicator"]')).toBeTruthy();
	});

	it('shows the name of each mode in a tooltip, the same as its accessible name', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(ThemeSwitch, { labels });
		await expectTooltip(getByRole('button', { name: 'Dark' }), 'Dark');
	});

	it('closes the tooltip of the mode chosen from the keyboard', async () => {
		vi.useFakeTimers();
		setMedia('(prefers-reduced-motion: reduce)', true);
		const { getByRole } = render(ThemeSwitch, { labels });
		const dark = getByRole('button', { name: 'Dark' });
		await expectTooltip(dark, 'Dark');
		await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).keyboard('{Enter}');
		expect(theme.mode).toBe('dark');
		await vi.runOnlyPendingTimersAsync();
		expect(dark.hasAttribute('aria-describedby')).toBe(false);
	});

	it('applies the theme at once under reduced motion, with nothing to slide', async () => {
		setMedia('(prefers-reduced-motion: reduce)', true);
		const { getByRole } = render(ThemeSwitch, { labels });
		await fireEvent.click(getByRole('button', { name: 'Dark' }));
		expect(theme.mode).toBe('dark');
	});

	it('keeps a second choice highlighted while the first one still crossfades', async () => {
		// A crossfade that lasts 400 ms, as a view transition of the page would.
		const startViewTransition = (update: () => void) => {
			update();
			const finished = new Promise<void>((done) => setTimeout(done, 400));
			return { finished, ready: Promise.resolve(), updateCallbackDone: Promise.resolve() };
		};
		Object.assign(document, { startViewTransition });
		fakeTimers();
		try {
			const { getByRole } = render(ThemeSwitch, { labels });
			const pressed = () =>
				['System', 'Dark', 'Light'].filter(
					(name) => getByRole('button', { name }).getAttribute('aria-pressed') === 'true'
				);
			await fireEvent.click(getByRole('button', { name: 'Light' }));
			// The first theme change starts once the highlight has slid (200 ms), then crossfades until
			// 600 ms; Dark is chosen at 450 ms, and its own change waits for its slide, until 650 ms.
			await vi.advanceTimersByTimeAsync(450);
			await fireEvent.click(getByRole('button', { name: 'Dark' }));
			for (let step = 0; step < 8; step++) {
				expect(pressed()).toEqual(['Dark']);
				await vi.advanceTimersByTimeAsync(40);
			}
			// 770 ms: Dark's change started at 650 ms.
			expect(pressed()).toEqual(['Dark']);
			expect(theme.mode).toBe('dark');
		} finally {
			Reflect.deleteProperty(document, 'startViewTransition');
		}
	});

	it('requires the labels that name its icon buttons', () => {
		// @ts-expect-error `labels` is required: each button shows only an icon.
		const props: ComponentProps<typeof ThemeSwitch> = {};
		expect(props.labels).toBeUndefined();
		const withoutDark = { group: 'Theme', system: 'System', light: 'Light' };
		// @ts-expect-error `labels.dark` is required: it names the dark mode's button.
		const partial: ComponentProps<typeof ThemeSwitch> = { labels: withoutDark };
		expect(partial.labels.group).toBe('Theme');
	});
});

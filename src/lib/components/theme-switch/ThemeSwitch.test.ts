/**
 * Tests of `ThemeSwitch`: its labelled buttons, whose names its types require, the pressed mode,
 * choosing a theme (on the click), a second choice while the first still crossfades the page, and a
 * mode chosen from the keyboard closing its tooltip.
 * @module
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { tick, type ComponentProps } from 'svelte';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { expectTooltip } from '../../../test/tooltip';
import ThemeSwitch from './ThemeSwitch.svelte';
import { theme } from '#lib/theme.svelte.js';
import { setMedia } from '../../../test/setup';

const labels = { group: 'Theme', system: 'System', dark: 'Dark', light: 'Light' };

afterEach(async () => {
	vi.useRealTimers();
	await theme.set('system');
	localStorage.clear();
});

describe('ThemeSwitch', () => {
	it('presses the chosen mode and applies the theme', async () => {
		const { getByRole } = render(ThemeSwitch, { labels });
		expect(getByRole('group', { name: 'Theme' })).toBeTruthy();
		expect(getByRole('button', { name: 'System' }).getAttribute('aria-pressed')).toBe('true');

		await fireEvent.click(getByRole('button', { name: 'Light' }));
		expect(getByRole('button', { name: 'Light' }).getAttribute('aria-pressed')).toBe('true');
		expect(getByRole('button', { name: 'System' }).getAttribute('aria-pressed')).toBe('false');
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

	it('keeps the later of two choices once the crossfade of the first ends', async () => {
		// Crossfades the test ends itself, as view transitions of the page would.
		const ends: (() => void)[] = [];
		const startViewTransition = (update: () => void) => {
			update();
			const finished = new Promise<void>((end) => ends.push(end));
			return { finished, ready: Promise.resolve(), updateCallbackDone: Promise.resolve() };
		};
		Object.assign(document, { startViewTransition });
		try {
			const { getByRole } = render(ThemeSwitch, { labels });
			const slide = vi.spyOn(theme, 'set');
			await fireEvent.click(getByRole('button', { name: 'Light' }));
			await fireEvent.click(getByRole('button', { name: 'Dark' }));
			ends[0]();
			await slide.mock.results[0].value;
			await tick();
			expect(getByRole('button', { name: 'Dark' }).getAttribute('aria-pressed')).toBe('true');
			expect(getByRole('button', { name: 'Light' }).getAttribute('aria-pressed')).toBe('false');
			expect(document.documentElement.dataset.crossfade).toBe('');
			ends[1]();
			await waitFor(() => expect(document.documentElement.dataset.crossfade).toBeUndefined());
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

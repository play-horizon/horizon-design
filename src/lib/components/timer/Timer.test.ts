/**
 * Tests of `Timer`: it starts paused, its buttons are named by `labels` (with the same tooltip),
 * one button starts, pauses and resumes it and keeps the focus, reset stays in place, and a time
 * of a day or more shows its days; every button's name is required by the types, the buttons
 * showing only an icon.
 * @module
 */
import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import { expectTooltip } from '../../../test/tooltip';
import Timer from './Timer.svelte';

const labels = { start: 'Start', pause: 'Pause', resume: 'Resume', reset: 'Reset' };

describe('Timer', () => {
	it('starts paused, waiting for its start button', async () => {
		// Ark's timer reads `performance.now()` on each animation frame: both are faked, so the test
		// moves the clock itself.
		vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
		try {
			const { getByRole, queryByRole, container } = render(Timer, { labels, startMs: 5_000 });
			const time = () =>
				container.querySelector('[data-slot="timer-time"]')?.textContent?.replace(/\s/g, '');
			expect(getByRole('button', { name: 'Start' })).toBeTruthy();
			expect(queryByRole('button', { name: 'Pause' })).toBeNull();
			await vi.advanceTimersByTimeAsync(3_000);
			expect(time()).toBe('00:00:05');

			// Started, the same clock moves it: 5 s, then 3 s later, 8 s.
			await fireEvent.click(getByRole('button', { name: 'Start' }));
			await vi.advanceTimersByTimeAsync(3_000);
			expect(time()).toBe('00:00:08');
		} finally {
			vi.useRealTimers();
		}
	});

	it('shows the name of each button in its tooltip', async () => {
		const { getByRole } = render(Timer, { labels });
		await expectTooltip(getByRole('button', { name: 'Start' }), 'Start');
	});

	it('starts, pauses and resumes with one button, which keeps the focus', async () => {
		const { getByRole, queryByRole } = render(Timer, { labels });
		const toggle = getByRole('button', { name: 'Start' });
		toggle.focus();

		await fireEvent.click(toggle);
		expect(getByRole('button', { name: 'Pause' })).toBe(toggle);
		expect(queryByRole('button', { name: 'Start' })).toBeNull();
		await fireEvent.click(toggle);
		expect(getByRole('button', { name: 'Resume' })).toBe(toggle);
		await fireEvent.click(toggle);
		expect(getByRole('button', { name: 'Pause' })).toBe(toggle);
		expect(document.activeElement).toBe(toggle);
	});

	it('keeps its reset button in place, and the focus on it', async () => {
		const { getByRole } = render(Timer, { labels, startMs: 5_000 });
		const reset = getByRole('button', { name: 'Reset' });
		await fireEvent.click(getByRole('button', { name: 'Start' }));
		await fireEvent.click(getByRole('button', { name: 'Pause' }));
		reset.focus();

		// Reset from paused brings the timer back to its start, waiting for its start button.
		await fireEvent.click(reset);
		expect(getByRole('button', { name: 'Start' })).toBeTruthy();
		expect(getByRole('button', { name: 'Reset' })).toBe(reset);
		expect(document.activeElement).toBe(reset);
	});

	it('shows the days in front of the hours from one day on', () => {
		const time = (startMs: number) =>
			render(Timer, { labels, countdown: true, startMs })
				.container.querySelector('[data-slot="timer-time"]')
				?.textContent?.replace(/\s/g, '');
		// 25 h = 1 day and 1 hour; 2 h 3 min 4 s has no day.
		expect(time(25 * 3_600_000)).toBe('01:01:00:00');
		expect(time(2 * 3_600_000 + 3 * 60_000 + 4_000)).toBe('02:03:04');
	});

	it('requires a name for every button, which shows only an icon', () => {
		const { reset, ...withoutReset } = labels;
		// @ts-expect-error the reset button's name, its tooltip, is required.
		const noReset: ComponentProps<typeof Timer> = { labels: withoutReset };
		// @ts-expect-error the buttons' names are required.
		const noLabels: ComponentProps<typeof Timer> = {};
		expect([reset, noReset.labels.start, noLabels.labels]).toEqual(['Reset', 'Start', undefined]);
	});
});

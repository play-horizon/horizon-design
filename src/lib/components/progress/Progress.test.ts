/**
 * Tests of `Progress`: the label, required, names the bar, shown or kept for assistive technology
 * only, `showValue` shows the percentage, and a value outside the bounds is clamped.
 * @module
 */
import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import Progress from './Progress.svelte';

describe('Progress', () => {
	it('is a progress bar named by its label', () => {
		const { getByRole } = render(Progress, { label: 'Upload', value: 30, max: 60 });
		const bar = getByRole('progressbar', { name: 'Upload' });
		expect(bar.getAttribute('aria-valuenow')).toBe('30');
		expect(bar.getAttribute('aria-valuemax')).toBe('60');
	});

	it('keeps a hidden label as its name, and requires one', () => {
		const { getByRole, queryByText } = render(Progress, {
			label: 'Storage',
			hideLabel: true,
			value: 90
		});
		expect(getByRole('progressbar', { name: 'Storage' })).toBeTruthy();
		expect(queryByText('Storage')).toBeNull();
		// @ts-expect-error `label` is required: a bar named by its value says nothing of what progresses.
		const props: ComponentProps<typeof Progress> = { value: 90 };
		expect(props.label).toBeUndefined();
	});

	it('shows the value as a percentage', () => {
		const { getByText } = render(Progress, {
			label: 'Upload',
			value: 30,
			max: 60,
			showValue: true
		});
		expect(getByText('50%')).toBeTruthy();
	});

	it('clamps a value outside its bounds', () => {
		const over = render(Progress, { label: 'Upload', value: 150, showValue: true });
		expect(over.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
		expect(over.getByText('100%')).toBeTruthy();
		over.unmount();

		const { getByRole, getByText } = render(Progress, {
			label: 'Upload',
			value: 5,
			min: 10,
			max: 20,
			showValue: true
		});
		expect(getByRole('progressbar').getAttribute('aria-valuenow')).toBe('10');
		expect(getByText('0%')).toBeTruthy();
	});
});

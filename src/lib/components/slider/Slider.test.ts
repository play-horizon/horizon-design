/**
 * Tests of `Slider`: one thumb per value, so a range has two, each named by the label, required,
 * shown or kept for assistive technology only, and starting from Ark's `defaultValue`; a click on
 * the label focuses the first thumb.
 * @module
 */
import type { ComponentProps } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import Slider from './Slider.svelte';

describe('Slider', () => {
	it('has one thumb for one value', () => {
		const { getAllByRole } = render(Slider, { label: 'Volume', defaultValue: [40] });
		const thumbs = getAllByRole('slider', { name: 'Volume' });
		expect(thumbs.map((thumb) => thumb.getAttribute('aria-valuenow'))).toEqual(['40']);
	});

	it('has two thumbs for a range', () => {
		const { getAllByRole } = render(Slider, { label: 'Price', defaultValue: [20, 80] });
		const thumbs = getAllByRole('slider', { name: 'Price' });
		expect(thumbs.map((thumb) => thumb.getAttribute('aria-valuenow'))).toEqual(['20', '80']);
	});

	it("keeps a hidden label as the thumbs' name, and requires one", () => {
		const { getAllByRole, getByText } = render(Slider, {
			label: 'Price',
			hideLabel: true,
			defaultValue: [20, 80]
		});
		expect(getAllByRole('slider', { name: 'Price' })).toHaveLength(2);
		expect(getByText('Price').classList.contains('sr-only')).toBe(true);
		// @ts-expect-error `label` is required: without it the thumbs have no name.
		const props: ComponentProps<typeof Slider> = { defaultValue: [40] };
		expect(props.label).toBeUndefined();
	});

	it('focuses the first thumb on a click on the label', async () => {
		const { getAllByRole, getByText } = render(Slider, { label: 'Price', defaultValue: [20, 80] });
		await userEvent.setup().click(getByText('Price'));
		expect(document.activeElement).toBe(getAllByRole('slider', { name: 'Price' })[0]);
	});
});

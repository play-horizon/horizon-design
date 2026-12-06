/**
 * Tests of `Checkbox`: the indeterminate state draws its dash (one horizontal bar), checking it
 * both reports the change and updates the box when the app listens to `onCheckedChange`, and a box
 * shown alone is named by its `aria-label`, which the types require without a label.
 * @module
 */
import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import Checkbox from './Checkbox.svelte';

describe('Checkbox', () => {
	it('draws the dash, not the check, while indeterminate', () => {
		const { container } = render(Checkbox, { checked: 'indeterminate', label: 'All games' });
		const indicators = [...container.querySelectorAll('[data-part="indicator"]')];
		expect(indicators.map((indicator) => indicator.hasAttribute('hidden'))).toEqual([true, false]);
		// Mingcute's minimize-fill: one bar, 3 units thick like the check, across the 24-unit box.
		const dash = indicators[1].querySelector('path[fill="currentColor"]')?.getAttribute('d');
		expect(dash?.startsWith('M19.27 10.524')).toBe(true);
	});

	it('reports a check and stays checked', async () => {
		const onCheckedChange = vi.fn();
		const { getByRole } = render(Checkbox, { label: 'Public', onCheckedChange });
		const box = getByRole('checkbox', { name: 'Public' }) as HTMLInputElement;
		await fireEvent.click(box);
		expect(onCheckedChange).toHaveBeenCalledWith(expect.objectContaining({ checked: true }));
		expect(box.checked).toBe(true);
	});

	it('names a box shown alone by its aria-label', () => {
		const { getByRole } = render(Checkbox, { 'aria-label': 'Select every game' });
		expect(getByRole('checkbox', { name: 'Select every game' })).toBeTruthy();
	});

	it('requires a name', () => {
		// @ts-expect-error a checkbox needs its label, its children or an aria-label
		const nameless: ComponentProps<typeof Checkbox> = { checked: true };
		// @ts-expect-error a visible label and an aria-label would give it two names
		const twice: ComponentProps<typeof Checkbox> = { label: 'Public', 'aria-label': 'Public' };
		expect([nameless, twice]).toHaveLength(2);
	});
});

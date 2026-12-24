/**
 * Tests of `useDescribedBy`, through the controls that draw a description of their own, `Select`,
 * `Switch` and `Slider`: the description describes the control without joining its name, a `Field`'s
 * help text comes before it, and without either the control has no `aria-describedby`.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import DescribedControls from './DescribedControls.test.svelte';

/** The texts an element's `aria-describedby` names, in order. */
function descriptionsOf(element: Element): (string | undefined)[] {
	const ids = element.getAttribute('aria-describedby')?.split(' ') ?? [];
	return ids.map((id) => document.getElementById(id)?.textContent?.trim());
}

const controls = [
	['combobox', 'Region'],
	['switch', 'Sound'],
	// Named by its `aria-label`, without a label drawn.
	['switch', 'Music'],
	['slider', 'Volume']
] as const;

describe('useDescribedBy', () => {
	it('describes each control by its description, out of its name', () => {
		const { getByRole } = render(DescribedControls, { description: 'Applies at once.' });
		for (const [role, name] of controls) {
			expect(descriptionsOf(getByRole(role, { name })), role).toEqual(['Applies at once.']);
		}
	});

	it("puts the help text of the field around a control before the control's own", () => {
		const { getByRole } = render(DescribedControls, {
			description: 'Applies at once.',
			helperText: 'For every player.'
		});
		for (const [role, name] of controls) {
			expect(descriptionsOf(getByRole(role, { name })), role).toEqual([
				'For every player.',
				'Applies at once.'
			]);
		}
	});

	it('leaves a control without a description undescribed', () => {
		const { getByRole } = render(DescribedControls);
		for (const [role, name] of controls) {
			expect(getByRole(role, { name }).hasAttribute('aria-describedby'), role).toBe(false);
		}
	});
});

/**
 * Tests of `RadioGroup`: Ark's `defaultValue` chooses the first option, an `onValueChange` of the
 * app runs without breaking the bound `value`, a disabled option is marked, and a group without a
 * label is named by its `aria-label`, which the types require then.
 * @module
 */
import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import RadioGroup from './RadioGroup.svelte';

const items = [
	{ value: 'free', label: 'Free' },
	{ value: 'pro', label: 'Pro' },
	{ value: 'team', label: 'Team', disabled: true }
];

describe('RadioGroup', () => {
	it('connects each focusable radio to the text of its option', () => {
		const { getByRole } = render(RadioGroup, { label: 'Plan', items });
		for (const { label } of items) {
			const radio = getByRole('radio', { name: label });
			const id = radio.getAttribute('aria-labelledby');
			expect(id && document.getElementById(id)?.textContent).toBe(label);
		}
	});

	it('starts from defaultValue when no value is bound', () => {
		const { getByRole } = render(RadioGroup, { label: 'Plan', items, defaultValue: 'pro' });
		expect(getByRole('radiogroup', { name: 'Plan' })).toBeTruthy();
		expect((getByRole('radio', { name: 'Pro' }) as HTMLInputElement).checked).toBe(true);
		expect((getByRole('radio', { name: 'Free' }) as HTMLInputElement).checked).toBe(false);
	});

	it('keeps the value in step with an onValueChange of the app', async () => {
		const onValueChange = vi.fn();
		let bound: string | null = 'free';
		const { getByRole } = render(RadioGroup, {
			label: 'Plan',
			items,
			// An accessor pair is how Svelte passes `bind:value`.
			get value() {
				return bound;
			},
			set value(next: string | null) {
				bound = next;
			},
			onValueChange
		});
		await fireEvent.click(getByRole('radio', { name: 'Pro' }));
		expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ value: 'pro' }));
		expect(bound).toBe('pro');
	});

	it('marks a disabled option', () => {
		const { getByRole } = render(RadioGroup, { label: 'Plan', items });
		const team = getByRole('radio', { name: 'Team' }) as HTMLInputElement;
		expect(team.disabled).toBe(true);
		expect(team.closest('label')?.hasAttribute('data-disabled')).toBe(true);
	});

	it('names a group without a label by its aria-label', () => {
		const { getByRole } = render(RadioGroup, { 'aria-label': 'Plan', items });
		expect(getByRole('radiogroup', { name: 'Plan' })).toBeTruthy();
	});

	it('requires a name for the group', () => {
		// @ts-expect-error a group needs its label or an aria-label
		const nameless: ComponentProps<typeof RadioGroup> = { items };
		// @ts-expect-error a visible label and an aria-label would give it two names
		const twice: ComponentProps<typeof RadioGroup> = { label: 'Plan', 'aria-label': 'Plan', items };
		expect([nameless, twice]).toHaveLength(2);
	});
});

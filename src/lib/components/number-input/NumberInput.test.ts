/**
 * Tests of `NumberInput`: Ark's `defaultValue` sets the first value, an `onValueChange` of the
 * app runs without breaking the bound `value`, every string announced comes from the app, the
 * step buttons show their names as tooltips, and a press on the frame around the text focuses it.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import NumberInput from './NumberInput.svelte';
import { expectTooltip } from '../../../test/tooltip';

const translations = {
	incrementLabel: 'Increase',
	decrementLabel: 'Decrease',
	roleDescription: 'number field'
};

/** The values of `attribute` on every element of the document, in document order. */
function attributeValues(attribute: string): (string | null)[] {
	return [...document.querySelectorAll(`[${attribute}]`)].map((element) =>
		element.getAttribute(attribute)
	);
}

describe('NumberInput', () => {
	it('announces only the strings of the app', () => {
		render(NumberInput, { label: 'Quantity', translations });
		expect(attributeValues('aria-roledescription')).toEqual(['number field']);
		expect(attributeValues('aria-label')).toEqual(['Increase', 'Decrease']);
	});

	it('focuses its text on a press on its frame', async () => {
		const { container, getByRole } = render(NumberInput, { label: 'Quantity', translations });
		const frame = container.querySelector('[data-field-frame]');
		if (!frame) throw new Error('NumberInput renders no frame');
		await fireEvent.pointerDown(frame);
		expect(document.activeElement).toBe(getByRole('spinbutton', { name: 'Quantity' }));
	});

	it('starts from defaultValue when no value is bound', () => {
		const { getByRole } = render(NumberInput, {
			label: 'Quantity',
			defaultValue: '5',
			translations
		});
		expect((getByRole('spinbutton', { name: 'Quantity' }) as HTMLInputElement).value).toBe('5');
	});

	it('keeps the value in step with an onValueChange of the app', async () => {
		const onValueChange = vi.fn();
		let bound = '5';
		const { getByRole } = render(NumberInput, {
			label: 'Quantity',
			// An accessor pair is how Svelte passes `bind:value`.
			get value() {
				return bound;
			},
			set value(next: string) {
				bound = next;
			},
			onValueChange,
			translations
		});
		await fireEvent.pointerDown(getByRole('button', { name: 'Increase' }), { button: 0 });
		expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ value: '6' }));
		expect(bound).toBe('6');
	});

	it('shows each step button by its name as a tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(NumberInput, { label: 'Quantity', translations });
		await expectTooltip(getByRole('button', { name: 'Increase' }), 'Increase');
		await expectTooltip(getByRole('button', { name: 'Decrease' }), 'Decrease');
	});

	it('requires the name of each step button', () => {
		const noIncrement: ComponentProps<typeof NumberInput> = {
			// @ts-expect-error `incrementLabel` is required: the increment button shows only an icon.
			translations: { decrementLabel: 'Decrease', roleDescription: 'number field' }
		};
		expect(noIncrement.translations.incrementLabel).toBeUndefined();
		const noDecrement: ComponentProps<typeof NumberInput> = {
			// @ts-expect-error `decrementLabel` is required: the decrement button shows only an icon.
			translations: { incrementLabel: 'Increase', roleDescription: 'number field' }
		};
		expect(noDecrement.translations.decrementLabel).toBeUndefined();
	});
});

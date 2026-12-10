/**
 * Tests of `Input`: the bound value follows what the user types, as typed for a number input too,
 * `invalid` marks the input for assistive technology, a `Field` around it gives it its label,
 * description and states, and a press on the frame around the text focuses it.
 * @module
 */
import { tick } from 'svelte';
import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import Input from './Input.svelte';
import InputInField from './Input.test.svelte';

describe('Input', () => {
	it('binds the typed text', async () => {
		const bound = $state({ value: 'sam' });
		const { getByRole } = render(Input, {
			props: {
				'aria-label': 'Username',
				get value() {
					return bound.value;
				},
				set value(next: string) {
					bound.value = next;
				}
			}
		});
		const input = getByRole('textbox', { name: 'Username' });
		if (!(input instanceof HTMLInputElement)) throw new Error('Input renders no <input>');
		expect(input.value).toBe('sam');
		await fireEvent.input(input, { target: { value: 'samira' } });
		expect(bound.value).toBe('samira');
	});

	it('binds a number input as its text', async () => {
		const bound: { value?: string } = $state({ value: '1.50' });
		const { getByRole } = render(Input, {
			props: {
				'aria-label': 'Players',
				type: 'number',
				get value() {
					return bound.value;
				},
				set value(next: string | undefined) {
					bound.value = next;
				}
			}
		});
		const input = getByRole('spinbutton', { name: 'Players' });
		if (!(input instanceof HTMLInputElement)) throw new Error('Input renders no <input>');
		expect(input.value).toBe('1.50');
		// Svelte reads these as 7 and 12345678901234567000.
		for (const text of ['007', '12345678901234567890']) {
			await fireEvent.input(input, { target: { value: text } });
			await tick();
			expect(input.value).toBe(text);
			expect(bound.value).toBe(text);
		}
		await fireEvent.input(input, { target: { value: '' } });
		expect(bound.value).toBe('');
		bound.value = '2.50';
		await tick();
		expect(input.value).toBe('2.50');
	});

	it('leaves an unset range unset', async () => {
		const bound: { value?: string } = $state({});
		const { getByRole } = render(Input, {
			props: {
				'aria-label': 'Volume',
				type: 'range',
				get value() {
					return bound.value;
				},
				set value(next: string | undefined) {
					bound.value = next;
				}
			}
		});
		await tick();
		expect(bound.value).toBeUndefined();
		await fireEvent.input(getByRole('slider', { name: 'Volume' }), { target: { value: '30' } });
		expect(bound.value).toBe('30');
	});

	it('takes its label, description and states from a field around it', () => {
		const { getByRole, getByText } = render(InputInField);
		const input = getByRole('textbox', { name: 'Email' });
		expect(input.getAttribute('aria-invalid')).toBe('true');
		expect(input.hasAttribute('required')).toBe(true);
		const description = input.getAttribute('aria-describedby')?.split(' ') ?? [];
		expect(description).toContain(getByText('Enter a valid email.').id);
	});

	it('focuses its text on a press on its frame', async () => {
		const { container, getByRole } = render(Input, { 'aria-label': 'Username' });
		const frame = container.querySelector('[data-field-frame]');
		if (!frame) throw new Error('Input renders no frame');
		await fireEvent.pointerDown(frame);
		expect(document.activeElement).toBe(getByRole('textbox', { name: 'Username' }));
	});

	it('marks an invalid value', () => {
		const { getByRole } = render(Input, { 'aria-label': 'Email', invalid: true });
		expect(getByRole('textbox', { name: 'Email' }).getAttribute('aria-invalid')).toBe('true');
	});
});

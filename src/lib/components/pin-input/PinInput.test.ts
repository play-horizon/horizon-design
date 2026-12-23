/**
 * Tests of `PinInput`: one field per character of `count`, each named by Ark's translations, and
 * Ark's `defaultValue` filling the first ones; `groupSize` parting the fields into groups; a hint
 * describing the fields.
 * @module
 */
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import PinInput from './PinInput.svelte';
import PinInputInField from './PinInputInField.test.svelte';

describe('PinInput', () => {
	it('shows one named field per character, filled from defaultValue', () => {
		const { getAllByRole } = render(PinInput, {
			label: 'Code',
			count: 5,
			defaultValue: ['1', '2'],
			translations: {
				inputLabel: (index: number, length: number) => `Digit ${index + 1} of ${length}`
			}
		});
		const fields = getAllByRole('textbox') as HTMLInputElement[];
		expect(fields.map((field) => field.getAttribute('aria-label'))).toEqual([
			'Digit 1 of 5',
			'Digit 2 of 5',
			'Digit 3 of 5',
			'Digit 4 of 5',
			'Digit 5 of 5'
		]);
		expect(fields.map((field) => field.value)).toEqual(['1', '2', '', '', '']);
	});

	const separators = '[data-slot=pin-input-separator]';
	const translations = { inputLabel: (index: number) => `Character ${index + 1}` };

	it('parts the fields into groups of groupSize, with nothing before the first or after the last', () => {
		const { container } = render(PinInput, { count: 8, groupSize: 4, translations });
		const row = container.querySelector('[data-part=control]')!;
		expect([...row.children].map((child) => (child.matches(separators) ? '-' : 'x')).join('')).toBe(
			'xxxx-xxxx'
		);
	});

	it('is described by its hint', () => {
		const children = createRawSnippet(() => ({ render: () => '<p>As in the email.</p>' }));
		const { getByRole } = render(PinInput, { label: 'Code', translations, children });
		const hint = getByRole('group').getAttribute('aria-describedby');
		expect(document.getElementById(hint!)?.textContent).toBe('As in the email.');
	});

	it('is described by nothing without a hint', () => {
		const { getByRole } = render(PinInput, { label: 'Code', translations });
		expect(getByRole('group').hasAttribute('aria-describedby')).toBe(false);
	});

	it('is described by the texts of its Field, then by its hint', () => {
		const { container } = render(PinInputInField, { translations });
		const described = container
			.querySelector('[data-part=control]')!
			.getAttribute('aria-describedby')!
			.split(' ');
		expect(described.map((id) => document.getElementById(id)?.textContent?.trim())).toEqual([
			'8 characters.',
			'As in the email.'
		]);
	});

	it('is one group without groupSize', () => {
		const { container } = render(PinInput, { count: 8, translations });
		expect(container.querySelectorAll(separators)).toHaveLength(0);
	});
});

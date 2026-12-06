/**
 * Tests of `Field`: a required field marks its label with an asterisk, or with the
 * `requiredIndicator` given, hidden from assistive technology; a field that isn't required has no
 * mark.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import Field from './Field.svelte';

describe('Field', () => {
	it('marks the label of a required field with an asterisk', () => {
		const { container } = render(Field, { label: 'World name', required: true });
		const mark = container.querySelector('[data-slot=field-required-indicator]');
		expect(mark?.textContent?.trim()).toBe('*');
		expect(mark?.getAttribute('aria-hidden')).toBe('true');
		expect(mark?.closest('label')).not.toBeNull();
	});

	it('marks it with the requiredIndicator given', () => {
		const { container } = render(Field, {
			label: 'World name',
			required: true,
			requiredIndicator: '(required)'
		});
		const mark = container.querySelector('[data-slot=field-required-indicator]');
		expect(mark?.textContent?.trim()).toBe('(required)');
	});

	it('has no mark when the field is not required', () => {
		const { container } = render(Field, { label: 'World name', requiredIndicator: '(required)' });
		expect(container.querySelector('[data-slot=field-required-indicator]')).toBeNull();
	});
});

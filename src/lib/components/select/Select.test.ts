/**
 * Tests of `Select`: Ark's `defaultValue` chooses the first option, the placeholder shows while
 * none is chosen, a hidden label still names the field, and what `itemEnd` draws after an option's
 * text leaves the option's name and the field's text alone.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render } from '@testing-library/svelte';
import Select from './Select.svelte';
import type { SelectItem } from './select-item';

const items = [
	{ label: 'Svelte', value: 'svelte' },
	{ label: 'React', value: 'react' }
];

describe('Select', () => {
	it('starts from defaultValue when no value is bound', () => {
		const { getByRole } = render(Select, { items, label: 'Framework', defaultValue: ['react'] });
		expect(getByRole('combobox', { name: 'Framework' }).textContent).toContain('React');
	});

	it('shows the placeholder while nothing is chosen', () => {
		const { getByRole } = render(Select, { items, label: 'Framework', placeholder: 'Choose one' });
		expect(getByRole('combobox', { name: 'Framework' }).textContent).toContain('Choose one');
	});

	it('keeps a hidden label for assistive technology', () => {
		const { getByRole, container } = render(Select, { items, label: 'Framework', hideLabel: true });
		expect(getByRole('combobox', { name: 'Framework' })).toBeTruthy();
		const label = container.querySelector('[data-slot=select-label]');
		expect(label?.classList.contains('sr-only')).toBe(true);
	});

	it("draws itemEnd after an option's text, out of its name and of the field", async () => {
		const itemEnd = createRawSnippet<[SelectItem]>((item) => ({
			render: () => `<i>${item().value} end</i>`
		}));
		const { findByRole, getByText } = render(Select, {
			items,
			itemEnd,
			label: 'Framework',
			defaultValue: ['react'],
			open: true
		});
		for (const { label, value } of items) {
			const option = await findByRole('option', { name: label });
			const end = getByText(`${value} end`);
			expect(option.contains(end)).toBe(true);
			const text = option.querySelector('[data-part="item-text"]')!;
			expect(text.compareDocumentPosition(end)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
		}
		const field = document.querySelector('[data-slot=select-trigger]');
		expect(field?.textContent?.trim()).toBe('React');
	});

	it('adds nothing to the options without itemEnd', async () => {
		const { findByRole } = render(Select, { items, label: 'Framework', open: true });
		const option = await findByRole('option', { name: 'React' });
		expect(option.querySelector('[data-slot=select-item-end]')).toBeNull();
		expect(option.hasAttribute('aria-labelledby')).toBe(false);
	});
});

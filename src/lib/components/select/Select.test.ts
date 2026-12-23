/**
 * Tests of `Select`: Ark's `defaultValue` chooses the first option, the placeholder shows while
 * none is chosen, a hidden label still names the field, what `itemEnd` draws after an option's text
 * leaves the option's name and the field's text alone, a form sends the chosen value, whether the
 * list has opened or not, and the keyboard highlights, finds and chooses an option, a disabled one
 * apart.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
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

	it('gives its value to a form before its list has opened, and after a choice', async () => {
		vi.useFakeTimers();
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const form = document.createElement('form');
		document.body.append(form);
		render(Select, {
			target: form,
			props: { items, label: 'Framework', name: 'framework', defaultValue: ['react'] }
		});
		await vi.runAllTimersAsync();
		expect(document.querySelector('[data-slot=select-item]')).toBeNull();
		expect(new FormData(form).get('framework')).toBe('react');

		await user.click(screen.getByRole('combobox', { name: 'Framework' }));
		await vi.runAllTimersAsync();
		// The list is in the document's body, out of the form.
		await user.click(screen.getByRole('option', { name: 'Svelte' }));
		await vi.runAllTimersAsync();
		expect(new FormData(form).get('framework')).toBe('svelte');
		form.remove();
	});

	it('highlights, finds and chooses an option with the keyboard', async () => {
		vi.useFakeTimers();
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const onValueChange = vi.fn();
		const { getByRole, getAllByRole } = render(Select, {
			items: [
				{ label: 'Angular', value: 'angular' },
				{ label: 'Ember', value: 'ember', disabled: true },
				...items
			],
			label: 'Framework',
			onValueChange
		});
		const highlighted = () =>
			getAllByRole('option')
				.filter((option) => option.hasAttribute('data-highlighted'))
				.map((option) => option.textContent?.trim());
		await user.tab();
		await user.keyboard('{ArrowDown}');
		await vi.runAllTimersAsync();
		expect(document.activeElement).toBe(getByRole('listbox', { name: 'Framework' }));
		expect(highlighted()).toEqual(['Angular']);
		await user.keyboard('{ArrowDown}');
		expect(highlighted()).toEqual(['Svelte']);
		expect(getByRole('listbox').getAttribute('aria-activedescendant')).toBe(
			getByRole('option', { name: 'Svelte' }).id
		);
		await user.keyboard('r');
		expect(highlighted()).toEqual(['React']);
		await user.keyboard('{Enter}');
		await vi.runAllTimersAsync();
		expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ value: ['react'] }));
		const field = getByRole('combobox', { name: 'Framework' });
		expect(document.activeElement).toBe(field);
		expect(field.textContent).toContain('React');
	});
});

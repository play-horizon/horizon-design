/**
 * Tests of `Listbox`: the list is named by its label, choosing an option updates the bound value
 * alongside `onValueChange`, and a disabled option can't be chosen; an icon-only option is named
 * by its label, which the types require, with its icon.
 * @module
 */
import type { ComponentProps, Snippet } from 'svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import Listbox from './Listbox.svelte';

const icon: Snippet = createRawSnippet(() => ({ render: () => '<svg aria-hidden="true"></svg>' }));

const items = [
	{ label: 'Parkour', value: 'parkour' },
	{ label: 'Racing', value: 'racing' }
];

describe('Listbox', () => {
	it('binds the chosen option and calls onValueChange', async () => {
		const bound = $state({ value: [] as string[] });
		const onValueChange = vi.fn();
		const { getByRole } = render(Listbox, {
			props: {
				label: 'Genre',
				items,
				onValueChange,
				get value() {
					return bound.value;
				},
				set value(next: string[]) {
					bound.value = next;
				}
			}
		});
		expect(getByRole('listbox', { name: 'Genre' })).toBeTruthy();

		await fireEvent.click(getByRole('option', { name: 'Racing' }));
		expect(bound.value).toEqual(['racing']);
		expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ value: ['racing'] }));
		expect(getByRole('option', { name: 'Racing' }).getAttribute('aria-selected')).toBe('true');
	});

	it("doesn't choose a disabled option", async () => {
		const onValueChange = vi.fn();
		const { getByRole } = render(Listbox, {
			props: {
				label: 'Genre',
				items: [...items, { label: 'Horror', value: 'horror', disabled: true }],
				onValueChange
			}
		});
		const horror = getByRole('option', { name: 'Horror' });
		expect(horror.getAttribute('aria-disabled')).toBe('true');

		await fireEvent.click(horror);
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it('names an icon-only option by its label', () => {
		const { getByRole } = render(Listbox, {
			props: {
				label: 'Text alignment',
				iconOnly: true,
				items: [
					{ label: 'Align left', value: 'left', icon },
					{ label: 'Align right', value: 'right', icon }
				]
			}
		});
		const option = getByRole('option', { name: 'Align right' });
		expect(option.textContent?.trim()).toBe('');
	});

	it('requires the label and the icon of an icon-only option', () => {
		const withoutLabel: ComponentProps<typeof Listbox> = {
			label: 'Text alignment',
			iconOnly: true,
			// @ts-expect-error an icon-only option shows no text: its label is its name and tooltip
			items: [{ value: 'left', icon }]
		};
		// @ts-expect-error an icon-only option shows its icon alone
		const withoutIcon: ComponentProps<typeof Listbox> = {
			label: 'Text alignment',
			iconOnly: true,
			items: [{ label: 'Align left', value: 'left' }]
		};
		expect([withoutLabel, withoutIcon]).toHaveLength(2);
	});
});

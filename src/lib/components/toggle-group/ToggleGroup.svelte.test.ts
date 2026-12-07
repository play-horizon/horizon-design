/**
 * Tests of `ToggleGroup`: pressing items updates the bound value alongside an `onValueChange`
 * callback, several items stay pressed, an icon-only item is named by its label, required, which
 * its tooltip shows, an item with a tooltip keeps its own part attributes and id, and an item that
 * is off, alone or with the whole group, stays focusable while it refuses presses; several items
 * stay pressed even when `multiple` says otherwise, which the types refuse; the group is a row
 * unless it is laid out as a column, as Ark's arrow keys read it (`data-orientation`).
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet, type ComponentProps } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import ToggleGroup from './ToggleGroup.svelte';
import type { ToggleGroupItem } from './toggle-group-item';
import { expectTooltip } from '../../../test/tooltip';

const icon = createRawSnippet(() => ({ render: () => '<svg aria-hidden="true"></svg>' }));

const items: ToggleGroupItem[] = [
	{ value: 'bold', label: 'Bold', icon, iconOnly: true },
	{ value: 'italic', label: 'Italic', icon, iconOnly: true }
];

describe('ToggleGroup', () => {
	it('keeps several items pressed and updates the bound value', async () => {
		const bound = $state({ value: [] as string[] });
		const onValueChange = vi.fn();
		const { getByRole } = render(ToggleGroup, {
			props: {
				items,
				'aria-label': 'Text style',
				onValueChange,
				get value() {
					return bound.value;
				},
				set value(next: string[]) {
					bound.value = next;
				}
			}
		});
		expect(getByRole('group', { name: 'Text style' })).toBeTruthy();

		await fireEvent.click(getByRole('button', { name: 'Italic' }));
		await fireEvent.click(getByRole('button', { name: 'Bold' }));
		expect(bound.value).toEqual(['italic', 'bold']);
		expect(onValueChange).toHaveBeenLastCalledWith(
			expect.objectContaining({ value: ['italic', 'bold'] })
		);
		expect(getByRole('button', { name: 'Italic' }).getAttribute('aria-pressed')).toBe('true');
		expect(getByRole('button', { name: 'Bold' }).getAttribute('aria-pressed')).toBe('true');
	});

	it('shows the label of an icon-only item in its tooltip, and the text of the others', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(ToggleGroup, {
			props: {
				items: [...items, { value: 'underline', label: 'Underline', icon }],
				'aria-label': 'Text style'
			}
		});
		const bold = getByRole('button', { name: 'Bold' });
		expect(bold.textContent?.trim()).toBe('');
		await expectTooltip(bold, 'Bold');
		expect(getByRole('button', { name: 'Underline' }).textContent?.trim()).toBe('Underline');
	});

	it('keeps an item that has a tooltip its own: its state, part attributes and id', () => {
		const { getByRole } = render(ToggleGroup, {
			props: { items, value: ['italic'], 'aria-label': 'Text style' }
		});
		const bold = getByRole('button', { name: 'Bold' });
		expect(bold.getAttribute('data-scope')).toBe('toggle-group');
		expect(bold.getAttribute('data-part')).toBe('item');
		expect(bold.getAttribute('data-state')).toBe('off');
		expect(getByRole('button', { name: 'Italic' }).getAttribute('data-state')).toBe('on');
		expect(bold.id).toMatch(/-item-bold$/);
	});

	it('keeps an item that is off focusable, refusing its presses', async () => {
		const onValueChange = vi.fn();
		const { getByRole } = render(ToggleGroup, {
			props: {
				items: [items[0], { ...items[1], disabled: true }],
				'aria-label': 'Text style',
				onValueChange
			}
		});
		const italic = getByRole('button', { name: 'Italic' });
		expect(italic.getAttribute('aria-disabled')).toBe('true');
		expect(italic.hasAttribute('disabled')).toBe(false);
		await fireEvent.click(italic);
		expect(onValueChange).not.toHaveBeenCalled();
		expect(italic.getAttribute('aria-pressed')).toBe('false');
		expect(getByRole('button', { name: 'Bold' }).hasAttribute('aria-disabled')).toBe(false);
	});

	it('turns every item off, each staying focusable, while the group is disabled', async () => {
		const onValueChange = vi.fn();
		const { getByRole } = render(ToggleGroup, {
			props: { items, disabled: true, 'aria-label': 'Text style', onValueChange }
		});
		expect(getByRole('group', { name: 'Text style' }).getAttribute('aria-disabled')).toBe('true');
		for (const name of ['Bold', 'Italic']) {
			const item = getByRole('button', { name });
			expect(item.getAttribute('aria-disabled')).toBe('true');
			expect(item.hasAttribute('disabled')).toBe(false);
			await fireEvent.click(item);
		}
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it('keeps several items pressed whatever multiple says, which its types refuse', async () => {
		const props: ComponentProps<typeof ToggleGroup> = {
			items,
			'aria-label': 'Text style',
			// @ts-expect-error A toggle group is always for several choices.
			multiple: false
		};
		const { getByRole } = render(ToggleGroup, { props });
		await fireEvent.click(getByRole('button', { name: 'Bold' }));
		await fireEvent.click(getByRole('button', { name: 'Italic' }));
		expect(getByRole('button', { name: 'Bold' }).getAttribute('aria-pressed')).toBe('true');
		expect(getByRole('button', { name: 'Italic' }).getAttribute('aria-pressed')).toBe('true');
	});

	it('requires the label of every item, and the icon of an icon-only one', () => {
		// @ts-expect-error `label` is required: it names the item, an icon alone too.
		const unnamed: ToggleGroupItem = { value: 'bold', icon, iconOnly: true };
		// @ts-expect-error `icon` is required by `iconOnly`.
		const iconless: ToggleGroupItem = { value: 'bold', label: 'Bold', iconOnly: true };
		expect([unnamed.value, iconless.value]).toEqual(['bold', 'bold']);
	});

	it('is a row by default, and a column when vertical', () => {
		const { getByRole } = render(ToggleGroup, { items, 'aria-label': 'Text style' });
		expect(getByRole('group', { name: 'Text style' }).dataset.orientation).toBe('horizontal');
		const { getByRole: getInColumn } = render(ToggleGroup, {
			items,
			orientation: 'vertical',
			'aria-label': 'Text style, vertical'
		});
		expect(getInColumn('group', { name: 'Text style, vertical' }).dataset.orientation).toBe(
			'vertical'
		);
	});
});

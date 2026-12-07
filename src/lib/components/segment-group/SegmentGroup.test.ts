/**
 * Tests of `SegmentGroup`: Ark's `defaultValue` chooses the first segment, an `onValueChange` of
 * the app runs without breaking the bound `value`, the underline variant draws a bar and no track,
 * a segment that is off, alone or with the whole group, can't be chosen but stays focusable, an
 * icon-only segment is named by its label, required, which its tooltip shows, and the value goes
 * with the form: not while the group is off (without unchecking another group of its name), but
 * for a single segment that is off and chosen through `value`; the group says it is a row
 * (`aria-orientation`) unless it is laid out as a column.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import SegmentGroup from './SegmentGroup.svelte';
import type { SegmentItem } from './segment-item';
import { tooltipOpenDelay } from '../../../test/tooltip';

const icon = createRawSnippet(() => ({ render: () => '<svg aria-hidden="true"></svg>' }));

const items = [
	{ value: 'day', label: 'Day' },
	{ value: 'week', label: 'Week' }
];

describe('SegmentGroup', () => {
	it('starts from defaultValue when no value is bound', () => {
		const { getByRole } = render(SegmentGroup, {
			items,
			defaultValue: 'week',
			'aria-label': 'Period'
		});
		expect(getByRole('radiogroup', { name: 'Period' })).toBeTruthy();
		expect((getByRole('radio', { name: 'Week' }) as HTMLInputElement).checked).toBe(true);
	});

	it('keeps the value in step with an onValueChange of the app', async () => {
		const onValueChange = vi.fn();
		let bound: string | null = 'day';
		const { getByRole } = render(SegmentGroup, {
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
		await fireEvent.click(getByRole('radio', { name: 'Week' }));
		expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ value: 'week' }));
		expect(bound).toBe('week');
	});

	it('draws the underline variant as a bar under the chosen segment, with no track', () => {
		const { container } = render(SegmentGroup, {
			items,
			variant: 'underline',
			defaultValue: 'day',
			'aria-label': 'Views'
		});
		const root = container.querySelector('[data-slot="segment-group"]');
		expect(root?.getAttribute('data-variant')).toBe('underline');
		expect(root?.classList.contains('bg-sunken')).toBe(false);
		expect(root?.classList.contains('border-b')).toBe(true);
		const indicator = container.querySelector('[data-slot="segment-group-indicator"]');
		expect(indicator?.classList.contains('h-0.5')).toBe(true);
		expect(indicator?.classList.contains('bg-primary')).toBe(true);
		// Placed along the row only: its top is left to its bottom edge, on the border.
		expect((indicator as HTMLElement).style.left).toBe('var(--left)');
		expect((indicator as HTMLElement).style.top).toBe('');
	});

	it('never chooses a disabled segment', async () => {
		let bound: string | null = 'day';
		const { getByRole } = render(SegmentGroup, {
			items: [items[0], { ...items[1], disabled: true }],
			'aria-label': 'Period',
			get value() {
				return bound;
			},
			set value(next: string | null) {
				bound = next;
			}
		});
		const week = getByRole('radio', { name: 'Week' }) as HTMLInputElement;
		// Off but focusable, so the keyboard reaches it and its tooltip names it.
		expect(week.disabled).toBe(false);
		expect(week.getAttribute('aria-disabled')).toBe('true');
		await userEvent.click(week.closest('label') ?? week);
		await userEvent.click(week);
		expect(bound).toBe('day');
		expect(week.checked).toBe(false);
		expect((getByRole('radio', { name: 'Day' }) as HTMLInputElement).checked).toBe(true);
	});

	it('turns every segment off, each staying focusable, while the group is disabled', async () => {
		const onValueChange = vi.fn();
		const { getByRole } = render(SegmentGroup, {
			items,
			disabled: true,
			'aria-label': 'Period',
			onValueChange
		});
		expect(getByRole('radiogroup', { name: 'Period' }).getAttribute('aria-disabled')).toBe('true');
		for (const name of ['Day', 'Week']) {
			const radio = getByRole('radio', { name }) as HTMLInputElement;
			expect(radio.disabled).toBe(false);
			expect(radio.getAttribute('aria-disabled')).toBe('true');
			await userEvent.click(radio);
		}
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it('names an icon-only segment by its label, shown in its tooltip', async () => {
		vi.useFakeTimers();
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const { getByRole } = render(SegmentGroup, {
			items: [
				{ value: 'list', label: 'List', icon, iconOnly: true },
				{ value: 'grid', label: 'Grid', icon, iconOnly: true }
			],
			defaultValue: 'list',
			'aria-label': 'Layout'
		});
		const grid = getByRole('radio', { name: 'Grid' });
		const segment = grid.closest('[data-slot="segment-group-item"]') as HTMLElement;
		expect(segment.textContent?.trim()).toBe('Grid');
		expect(segment.querySelector('[data-part="item-text"]')?.classList.contains('sr-only')).toBe(
			true
		);

		await user.tab();
		expect(document.activeElement).toBe(getByRole('radio', { name: 'List' }));
		await vi.advanceTimersByTimeAsync(0);
		expect(getByRole('tooltip').textContent?.trim()).toBe('List');
		await user.tab();

		await user.hover(segment);
		await vi.advanceTimersByTimeAsync(tooltipOpenDelay);
		expect(getByRole('tooltip').textContent?.trim()).toBe('Grid');
	});

	it('requires the label of every segment, and the icon of an icon-only one', () => {
		// @ts-expect-error `label` is required: it names the segment, an icon alone too.
		const unnamed: SegmentItem = { value: 'list', icon, iconOnly: true };
		// @ts-expect-error `icon` is required by `iconOnly`.
		const iconless: SegmentItem = { value: 'list', label: 'List', iconOnly: true };
		expect([unnamed.value, iconless.value]).toEqual(['list', 'list']);
	});

	it('sends its value with its form, except while it is off', () => {
		const form = document.createElement('form');
		document.body.append(form);
		try {
			const on = render(SegmentGroup, {
				target: form,
				props: { items, defaultValue: 'week', name: 'period', 'aria-label': 'Period' }
			});
			expect([...new FormData(form)]).toEqual([['period', 'week']]);
			on.unmount();
			render(SegmentGroup, {
				target: form,
				props: {
					items,
					defaultValue: 'week',
					name: 'period',
					disabled: true,
					'aria-label': 'Period'
				}
			});
			expect([...new FormData(form)]).toEqual([]);
		} finally {
			form.remove();
		}
	});

	it('keeps its value while another group of its name is off too', async () => {
		const first = document.createElement('form');
		const second = document.createElement('form');
		document.body.append(first, second);
		try {
			const firstGroup = render(SegmentGroup, {
				target: first,
				props: {
					items,
					defaultValue: 'week',
					name: 'period',
					disabled: true,
					'aria-label': 'First'
				}
			});
			render(SegmentGroup, {
				target: second,
				props: {
					items,
					defaultValue: 'day',
					name: 'period',
					disabled: true,
					'aria-label': 'Second'
				}
			});
			await firstGroup.rerender({
				items,
				defaultValue: 'week',
				name: 'period',
				disabled: false,
				'aria-label': 'First'
			});
			expect([...new FormData(first)]).toEqual([['period', 'week']]);
			expect([...new FormData(second)]).toEqual([]);
		} finally {
			first.remove();
			second.remove();
		}
	});

	it('sends a single segment that is off, chosen through value, with its form', () => {
		const form = document.createElement('form');
		document.body.append(form);
		try {
			render(SegmentGroup, {
				target: form,
				props: {
					items: items.map((item) => ({ ...item, disabled: item.value === 'week' })),
					defaultValue: 'week',
					name: 'period',
					'aria-label': 'Period'
				}
			});
			expect([...new FormData(form)]).toEqual([['period', 'week']]);
		} finally {
			form.remove();
		}
	});

	it('says it is a row by default, and a column when vertical', () => {
		const { getByRole } = render(SegmentGroup, { items, 'aria-label': 'Period' });
		const row = getByRole('radiogroup', { name: 'Period' });
		expect(row.getAttribute('aria-orientation')).toBe('horizontal');
		expect(row.dataset.orientation).toBe('horizontal');
		const { getByRole: getInColumn } = render(SegmentGroup, {
			items,
			orientation: 'vertical',
			'aria-label': 'Period, vertical'
		});
		const column = getInColumn('radiogroup', { name: 'Period, vertical' });
		expect(column.getAttribute('aria-orientation')).toBe('vertical');
		expect(column.dataset.orientation).toBe('vertical');
	});
});

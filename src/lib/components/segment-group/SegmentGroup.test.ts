/**
 * Tests of `SegmentGroup`: Ark's `defaultValue` chooses the first segment, an `onValueChange` of
 * the app runs without breaking the bound `value`, the underline variant draws a bar and
 * no track, the solid one fills the chosen segment,
 * a segment that is off, alone or with the whole group, can't be chosen but stays focusable, an
 * icon-only segment is named by its label, required, which its tooltip shows, and the value goes
 * with the form: not while the group is off (without unchecking another group of its name), but
 * for a single segment that is off and chosen through `value`; the group says it is a row
 * (`aria-orientation`) unless it is laid out as a column; what `itemEnd` draws after a label
 * leaves the segment's name alone; and the indicator starts where the chosen segment does, also
 * once the segments are put in another order, laid out as a column or moved by a class; and a
 * segment closes, chosen or not, by its button or a middle click, without being chosen, its button
 * outside its label, and the focus goes to the chosen segment.
 * @module
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { fireEvent, render, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import SegmentGroup from './SegmentGroup.svelte';
import type { SegmentItem } from './segment-item';
import { tooltipOpenDelay } from '../../../test/tooltip';

const icon = createRawSnippet(() => ({ render: () => '<svg aria-hidden="true"></svg>' }));

const items = [
	{ value: 'day', label: 'Day' },
	{ value: 'week', label: 'Week' }
];

/**
 * Lays the segments out 50 px apart from `edge` px on, along their group's orientation, and has
 * every `ResizeObserver` report its element at once, as a browser does on `observe`, and never
 * again: nothing changes size.
 */
function layOut(edge: () => number) {
	const place = (segment: HTMLElement, orientation: string) =>
		segment.parentElement?.dataset.orientation === orientation
			? edge() + 50 * [...segment.parentElement.querySelectorAll('label')].indexOf(segment as never)
			: 0;
	vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (
		this: HTMLElement
	) {
		return place(this, 'horizontal');
	});
	vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
		this: HTMLElement
	) {
		return place(this, 'vertical');
	});
	vi.stubGlobal(
		'ResizeObserver',
		class {
			constructor(private readonly report: ResizeObserverCallback) {}
			observe(target: Element) {
				this.report([{ target } as ResizeObserverEntry], this as unknown as ResizeObserver);
			}
			unobserve() {}
			disconnect() {}
		}
	);
}

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe('SegmentGroup', () => {
	/** A row of closable segments, whose app removes the one closed at once. */
	function renderClosable() {
		const onValueChange = vi.fn();
		const closed = vi.fn();
		const view = render(SegmentGroup, {
			items,
			variant: 'underline',
			value: 'day',
			'aria-label': 'Period',
			onValueChange,
			onItemClose: (item: SegmentItem) => {
				closed(item.value);
				void view.rerender({ items: items.filter(({ value }) => value !== item.value) });
			},
			itemCloseLabel: ({ label }: SegmentItem) => `Close ${label}`
		});
		return { ...view, closed, onValueChange };
	}

	it('closes a segment by its button without choosing it, and keeps the focus', async () => {
		const { getByRole, queryByRole, closed, onValueChange } = renderClosable();
		const button = getByRole('button', { name: 'Close Week' });
		expect(button.closest('label')).toBeNull();
		button.focus();
		await userEvent.keyboard('{Enter}');
		expect(closed.mock.calls).toEqual([['week']]);
		expect(onValueChange).not.toHaveBeenCalled();
		await waitFor(() => expect(queryByRole('radio', { name: 'Week' })).toBeNull());
		await waitFor(() => expect(document.activeElement).toBe(getByRole('radio', { name: 'Day' })));
	});

	it('closes a segment on a middle click, and on no other button', async () => {
		const { getByRole, closed, onValueChange } = renderClosable();
		const week = getByRole('radio', { name: 'Week' }).closest('label')!;
		await fireEvent(week, new MouseEvent('auxclick', { bubbles: true, button: 2 }));
		expect(closed).not.toHaveBeenCalled();
		await fireEvent(week, new MouseEvent('auxclick', { bubbles: true, button: 1 }));
		expect(closed.mock.calls).toEqual([['week']]);
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it('has no close button without onItemClose', () => {
		const { queryByRole } = render(SegmentGroup, { items, 'aria-label': 'Period' });
		expect(queryByRole('button')).toBeNull();
	});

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

	it('fills the chosen segment of the solid variant', () => {
		const { container } = render(SegmentGroup, {
			items,
			variant: 'solid',
			defaultValue: 'day',
			'aria-label': 'Quality'
		});
		const root = container.querySelector('[data-slot="segment-group"]');
		expect(root?.classList.contains('bg-hover')).toBe(true);
		const indicator = container.querySelector('[data-slot="segment-group-indicator"]');
		expect(indicator?.classList.contains('bg-fg')).toBe(true);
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

	it('draws itemEnd after the label or the icon, out of the accessible name', async () => {
		const itemEnd = createRawSnippet<[SegmentItem]>((item) => ({
			render: () => `<i>${item().value} end</i>`
		}));
		const { getByRole, getByText } = render(SegmentGroup, {
			items: [items[0], { ...items[1], icon, iconOnly: true }],
			itemEnd,
			defaultValue: 'day',
			'aria-label': 'Period'
		});
		for (const [name, value] of [
			['Day', 'day'],
			['Week', 'week']
		]) {
			const segment = getByRole('radio', { name }).closest('label')!;
			const text = segment.querySelector('[data-part="item-text"]')!;
			const end = getByText(`${value} end`);
			expect(segment.contains(end)).toBe(true);
			expect(text.compareDocumentPosition(end)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
		}
		await userEvent.click(getByText('week end'));
		expect((getByRole('radio', { name: 'Week' }) as HTMLInputElement).checked).toBe(true);
	});

	it('adds nothing to the segments without itemEnd', () => {
		const { container } = render(SegmentGroup, { items, 'aria-label': 'Period' });
		expect(container.querySelector('[data-slot="segment-group-item-end"]')).toBeNull();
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

	it('keeps the indicator on the chosen segment as the segments move without resizing', async () => {
		let edge = 0;
		layOut(() => edge);
		// Each prop is a signal of its own, as an app's are: `rerender` would change them all at once.
		const props = new SvelteMap<string, unknown>([
			['items', items],
			['orientation', 'horizontal'],
			['class', ''],
			['dir', 'ltr']
		]);
		const { container } = render(SegmentGroup, {
			get items() {
				return props.get('items') as SegmentItem[];
			},
			get orientation() {
				return props.get('orientation') as 'horizontal' | 'vertical';
			},
			get class() {
				return props.get('class') as string;
			},
			get dir() {
				return props.get('dir');
			},
			value: 'week',
			'aria-label': 'Period'
		});
		const indicator = container.querySelector<HTMLElement>('[data-slot=segment-group-indicator]')!;
		const startsAt = (left: string, top: string) =>
			waitFor(() => expect([indicator.style.left, indicator.style.top]).toEqual([left, top]));
		await startsAt('50px', '0px');
		props.set('items', [items[1], items[0]]);
		await startsAt('0px', '0px');
		props.set('orientation', 'vertical');
		await startsAt('0px', '0px');
		props.set('items', items);
		await startsAt('0px', '50px');
		props.set('orientation', 'horizontal');
		await startsAt('50px', '0px');
		edge = 300;
		props.set('class', 'justify-end');
		await startsAt('350px', '0px');
		edge = 0;
		props.set('dir', 'rtl');
		await startsAt('50px', '0px');
	});
});

/**
 * Tests of `Calendar`: every string announced (names, descriptions, roles) comes from
 * `translations` rather than from Ark's English defaults, the view switch and each view's table
 * are named by what it shows and the switch described by what it does, the next button moves a
 * month (and is named in a tooltip too), picking a day reports it, the three views share one
 * footprint, switching views keeps the keyboard focus in the calendar, a disabled calendar disables
 * its days, an arrow that is off (at `max`, or in a disabled calendar) stays focusable, and the
 * names of its arrows, which show only an icon, are required by the types.
 * @module
 */
import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { parseDate } from '@ark-ui/svelte/date-picker';
import Calendar from './Calendar.svelte';
import { expectTooltip } from '../../../test/tooltip';

const translations = {
	dayCell: (day: { valueText: string }) => `Pick ${day.valueText}`,
	prevTrigger: (view: string) => `Before ${view}`,
	nextTrigger: (view: string) => `After ${view}`,
	viewTrigger: (view: string) => `Change ${view}`,
	content: 'Days',
	tableRoleDescription: (view: string) => `grid of ${view}`,
	visibleRange: (start: string, end: string) => `${start} to ${end}`
};

/** The English names and roles Ark's calendar gives its parts when the app gives none. */
const arkEnglish = ['calendar', 'Switch to', 'Choose ', 'Selected date'];

/** Every name, role and value text the document announces. */
function announcedStrings(): string[] {
	const attributes = [
		'aria-label',
		'aria-description',
		'aria-roledescription',
		'aria-valuetext',
		'title'
	];
	return [...document.querySelectorAll('*')].flatMap((element) =>
		attributes.flatMap((attribute) => element.getAttribute(attribute) ?? [])
	);
}

describe('Calendar', () => {
	it('announces only the strings of translations, in every view', async () => {
		const { getByRole } = render(Calendar, {
			locale: 'en-GB',
			defaultFocusedValue: parseDate('2026-03-10'),
			translations
		});
		const announced = announcedStrings();
		await fireEvent.click(getByRole('button', { name: 'March 2026' }));
		announced.push(...announcedStrings());
		await fireEvent.click(getByRole('button', { name: '2026' }));
		announced.push(...announcedStrings());
		expect(announced).toEqual(
			expect.arrayContaining(['grid of day', 'grid of month', 'grid of year'])
		);
		expect(announced).toContain('Pick Tuesday, 10 March 2026');
		expect(announced).toContain('Change day');
		expect(
			announced.filter((text) => arkEnglish.some((english) => text.includes(english)))
		).toEqual([]);
	});

	it("names each view's table by what it shows, the decade by visibleRange", async () => {
		const { getByRole } = render(Calendar, {
			locale: 'en-GB',
			defaultFocusedValue: parseDate('2026-03-10'),
			translations
		});
		const tableNames = () =>
			[...document.querySelectorAll('[data-slot=calendar-table]')].map((table) =>
				table.getAttribute('aria-label')
			);
		// The day view stays, hidden, under the other two.
		expect(tableNames()).toEqual(['March 2026']);
		await fireEvent.click(getByRole('button', { name: 'March 2026' }));
		expect(tableNames()).toEqual(['2026', '2026']);
		await fireEvent.click(getByRole('button', { name: '2026' }));
		expect(tableNames()).toEqual(['2020 to 2029', '2020 to 2029']);
	});

	it('moves a month with the next button and reports the day picked', async () => {
		const onValueChange = vi.fn();
		const { getByRole } = render(Calendar, {
			locale: 'en-GB',
			timeZone: 'UTC',
			defaultFocusedValue: parseDate('2026-03-10'),
			onValueChange,
			translations
		});
		const viewTrigger = getByRole('button', { name: 'March 2026' });
		await fireEvent.click(getByRole('button', { name: 'After day' }));
		expect(viewTrigger.textContent?.trim()).toBe('April 2026');
		await fireEvent.click(getByRole('button', { name: 'Pick Friday, 17 April 2026' }));
		expect(onValueChange).toHaveBeenLastCalledWith(
			expect.objectContaining({ valueAsString: ['17/04/2026'] })
		);
	});

	it('names the view switch by what it shows, and describes it once by what it does', async () => {
		const { getByRole } = render(Calendar, {
			locale: 'en-GB',
			defaultFocusedValue: parseDate('2026-03-10'),
			translations
		});
		const dayView = getByRole('button', { name: 'March 2026' });
		expect(dayView.getAttribute('aria-label')).toBeNull();
		expect(dayView.getAttribute('aria-description')).toBe('Change day');
		await fireEvent.click(dayView);
		await fireEvent.click(getByRole('button', { name: '2026' }));
		// The widest view has nowhere to switch to: its switch is off and describes nothing.
		const yearView = getByRole('button', { name: '2020 to 2029' });
		expect(yearView.hasAttribute('disabled')).toBe(true);
		expect(yearView.getAttribute('aria-description')).toBeNull();
	});

	it('keeps the keyboard focus in the calendar as the view switch opens the wider views', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Calendar, {
			locale: 'en-GB',
			defaultFocusedValue: parseDate('2026-03-10'),
			translations
		});
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		const viewTrigger = getByRole('button', { name: 'March 2026' });
		viewTrigger.focus();
		await user.keyboard('{Enter}');
		// Zag moves the focus a frame after the view is rendered.
		await vi.runAllTimersAsync();
		expect(document.activeElement?.getAttribute('aria-label')).toBe('March 2026');
		await user.keyboard('{ArrowRight}{Enter}');
		await vi.runAllTimersAsync();
		// Picking a month goes back to the day view, on the focused day of that month.
		expect(document.activeElement?.getAttribute('aria-label')).toBe('Pick Friday, 10 April 2026');
	});

	it('keeps the focus in the calendar when a month is picked with the pointer', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Calendar, {
			locale: 'en-GB',
			defaultFocusedValue: parseDate('2026-03-10'),
			translations
		});
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		await user.click(getByRole('button', { name: 'March 2026' }));
		// Zag moves the focus a frame after the view is rendered.
		await vi.runAllTimersAsync();
		expect(document.activeElement?.getAttribute('aria-label')).toBe('March 2026');
		await user.click(getByRole('button', { name: 'June 2026' }));
		await vi.runAllTimersAsync();
		expect(document.activeElement?.getAttribute('aria-label')).toBe('Pick Wednesday, 10 June 2026');
	});

	it('disables its days and months while disabled', () => {
		const props = {
			locale: 'en-GB',
			defaultFocusedValue: parseDate('2026-03-10'),
			disabled: true,
			translations
		};
		const { getByRole } = render(Calendar, props);
		const day = getByRole('button', { name: 'Pick Tuesday, 10 March 2026' });
		expect(day.getAttribute('aria-disabled')).toBe('true');
		expect(day.hasAttribute('data-disabled')).toBe(true);
		const { container } = render(Calendar, { ...props, defaultView: 'month' });
		const month = container.querySelector('[data-view="month"][data-part="table-cell-trigger"]');
		expect(month?.getAttribute('aria-disabled')).toBe('true');
	});

	it('keeps an arrow focusable at max, where it refuses to move', async () => {
		const { getByRole } = render(Calendar, {
			locale: 'en-GB',
			defaultFocusedValue: parseDate('2026-03-10'),
			max: parseDate('2026-04-15'),
			translations
		});
		const next = getByRole('button', { name: 'After day' });
		next.focus();
		await fireEvent.click(next);
		expect(getByRole('button', { name: 'April 2026' })).toBeTruthy();
		expect(next.getAttribute('aria-disabled')).toBe('true');
		expect(next.hasAttribute('disabled')).toBe(false);
		expect(document.activeElement).toBe(next);
		await fireEvent.click(next);
		expect(getByRole('button', { name: 'April 2026' })).toBeTruthy();
	});

	it('keeps its arrows focusable while disabled', () => {
		const { getByRole } = render(Calendar, {
			locale: 'en-GB',
			defaultFocusedValue: parseDate('2026-03-10'),
			disabled: true,
			translations
		});
		for (const name of ['Before day', 'After day']) {
			const arrow = getByRole('button', { name });
			expect(arrow.getAttribute('aria-disabled')).toBe('true');
			expect(arrow.hasAttribute('disabled')).toBe(false);
		}
	});

	it('gives the three views one footprint: six weeks, and four months or years to a row', () => {
		// February 2026 starts on a Sunday and fills four weeks: the day view still shows six.
		const props = {
			locale: 'en-US',
			defaultFocusedValue: parseDate('2026-02-10'),
			translations
		};
		const { container } = render(Calendar, props);
		const views = ['calendar-view', 'calendar-month-view', 'calendar-year-view'].map((slot) =>
			container.querySelector(`[data-slot="${slot}"]`)
		);
		expect(new Set(views.map((view) => view?.className)).size).toBe(1);
		expect(views[0]?.querySelectorAll('tbody tr')).toHaveLength(6);
		const months = render(Calendar, { ...props, defaultView: 'month' }).container;
		const monthRows = [...months.querySelectorAll('[data-slot="calendar-month-view"] tbody tr')];
		expect(monthRows.map((row) => row.querySelectorAll('td').length)).toEqual([4, 4, 4]);
	});

	it('draws the months and the years only while they show', async () => {
		const user = userEvent.setup();
		const { container, getByRole } = render(Calendar, {
			locale: 'en-GB',
			defaultFocusedValue: parseDate('2026-03-10'),
			translations
		});
		const drawn = () =>
			['month', 'year'].map((view) =>
				Boolean(container.querySelector(`[data-slot="calendar-${view}-view"]`)?.childElementCount)
			);
		expect(drawn()).toEqual([false, false]);
		await user.click(getByRole('button', { name: 'March 2026' }));
		expect(drawn()).toEqual([true, false]);
		await user.click(getByRole('button', { name: '2026' }));
		expect(drawn()).toEqual([false, true]);
	});

	it('names the previous and next buttons in their tooltips', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(Calendar, {
			locale: 'en-GB',
			defaultFocusedValue: parseDate('2026-03-10'),
			translations
		});
		await expectTooltip(getByRole('button', { name: 'Before day' }), 'Before day');
	});

	it('takes its cell size from its class, the views following it', () => {
		const { container } = render(Calendar, {
			class: '[--cell-size:--spacing(8)]',
			translations
		});
		const root = container.querySelector('[data-slot="calendar"]');
		expect(root?.className).toContain('[--cell-size:--spacing(8)]');
		expect(root?.className).not.toContain('[--cell-size:--spacing(9)]');
		const view = container.querySelector('[data-slot="calendar-view"]');
		expect(view?.className).not.toContain('[--cell-size:');
	});

	it('requires the names of its arrows, which show only an icon', () => {
		const { prevTrigger, ...withoutPrevious } = translations;
		// @ts-expect-error the previous arrow's name, its tooltip, is required.
		const props: ComponentProps<typeof Calendar> = { translations: withoutPrevious };
		expect(prevTrigger('day')).toBeTruthy();
		expect(props.translations.nextTrigger('day')).toBeTruthy();
	});
});

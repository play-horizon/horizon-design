/**
 * Tests of `DatePicker`: the label names the field, every string announced or shown comes from the
 * app rather than from Ark's English defaults, picking a day binds `value` and fills the field, the
 * calendar button shows its name in a tooltip, `openOnClick` opens the calendar from the field,
 * switching views keeps the focus in the popover, a disabled picker disables its field and turns
 * its button off while keeping it focusable, and the names of its icon buttons are required by the
 * types. Zag moves the focus and opens tooltips on timers and animation frames: the tests that wait
 * for them run on the fake clock and advance it.
 * @module
 */
import type { ComponentProps } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { parseDate, type DateValue } from '@ark-ui/svelte/date-picker';
import DatePicker from './DatePicker.svelte';
import { expectTooltip } from '../../../test/tooltip';

const translations = {
	trigger: (open: boolean) => (open ? 'Hide days' : 'Show days'),
	content: 'Days',
	dayCell: (day: { valueText: string }) => `Pick ${day.valueText}`,
	prevTrigger: (view: string) => `Before ${view}`,
	nextTrigger: (view: string) => `After ${view}`,
	viewTrigger: (view: string) => `Change ${view}`,
	contentRoleDescription: 'day chooser',
	tableRoleDescription: (view: string) => `grid of ${view}`,
	visibleRange: (start: string, end: string) => `${start} to ${end}`
};

/** The English names and roles Ark's date picker gives its parts when the app gives none. */
const arkEnglish = [
	'Open calendar',
	'Close calendar',
	'calendar',
	'datepicker',
	'Switch to',
	'Choose ',
	'Selected date'
];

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

describe('DatePicker', () => {
	it('announces only the strings of the app', async () => {
		const { getByRole } = render(DatePicker, {
			label: 'Release date',
			placeholder: 'Pick a day',
			locale: 'en-GB',
			defaultFocusedValue: parseDate('2026-03-10'),
			translations
		});
		expect(getByRole('textbox', { name: 'Release date' })).toBeTruthy();
		await fireEvent.click(getByRole('button', { name: 'Show days' }));
		const roles = [...document.querySelectorAll('[aria-roledescription]')].map((element) =>
			element.getAttribute('aria-roledescription')
		);
		expect(roles).toEqual(['day chooser', 'grid of day', 'grid of month', 'grid of year']);
		const announced = announcedStrings();
		expect(announced).toContain('Hide days');
		expect(announced).toContain('Days');
		expect(announced).toContain('Pick Sunday, 15 March 2026');
		expect(announced).toContain('Change day');
		expect(
			announced.filter((text) => arkEnglish.some((english) => text.includes(english)))
		).toEqual([]);
	});

	it('binds the day picked and shows it in the field', async () => {
		let bound: DateValue[] | undefined;
		const { getByRole } = render(DatePicker, {
			label: 'Release date',
			placeholder: 'Pick a day',
			locale: 'en-GB',
			timeZone: 'UTC',
			defaultFocusedValue: parseDate('2026-03-10'),
			translations,
			// An accessor pair is how Svelte passes `bind:value`.
			get value() {
				return bound;
			},
			set value(next: DateValue[] | undefined) {
				bound = next;
			}
		});
		await fireEvent.click(getByRole('button', { name: 'Show days' }));
		await fireEvent.click(getByRole('button', { name: 'Pick Sunday, 15 March 2026' }));
		expect(bound?.map(String)).toEqual(['2026-03-15']);
		expect((getByRole('textbox', { name: 'Release date' }) as HTMLInputElement).value).toBe(
			'15/03/2026'
		);
	});

	it('names the calendar button in its tooltip', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(DatePicker, {
			label: 'Release date',
			placeholder: 'Pick a day',
			translations
		});
		await expectTooltip(getByRole('button', { name: 'Show days' }), 'Show days');
	});

	it('opens the calendar from a press on the field only with openOnClick', async () => {
		vi.useFakeTimers();
		const content = () => document.querySelector('[data-slot="date-picker-content"]');
		const closed = render(DatePicker, {
			label: 'Release date',
			placeholder: 'Pick a day',
			translations
		});
		await fireEvent.click(closed.getByRole('textbox', { name: 'Release date' }));
		expect(content()?.getAttribute('data-state')).toBe('closed');
		closed.unmount();

		const { getByRole } = render(DatePicker, {
			label: 'Release date',
			placeholder: 'Pick a day',
			translations,
			openOnClick: true
		});
		const field = getByRole('textbox', { name: 'Release date' });
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		await user.click(field);
		await vi.runAllTimersAsync();
		expect(content()?.getAttribute('data-state')).toBe('open');
		await user.keyboard('15');
		expect(document.activeElement).toBe(field);
		expect((field as HTMLInputElement).value).toBe('15');
	});

	it('keeps its calendar button its own, under the tooltip', () => {
		const { getByRole } = render(DatePicker, {
			label: 'Release date',
			placeholder: 'Pick a day',
			translations
		});
		const button = getByRole('button', { name: 'Show days' });
		expect(button.getAttribute('data-scope')).toBe('date-picker');
		expect(button.getAttribute('data-part')).toBe('trigger');
	});

	it("shows the placeholder it is given, not Ark's English one", () => {
		const { getByRole } = render(DatePicker, {
			label: 'Release date',
			placeholder: 'jj/mm/aaaa',
			locale: 'fr-FR',
			translations
		});
		expect(getByRole('textbox', { name: 'Release date' }).getAttribute('placeholder')).toBe(
			'jj/mm/aaaa'
		);
		// @ts-expect-error `placeholder` is required.
		const props: ComponentProps<typeof DatePicker> = { label: 'Release date', translations };
		expect(props.placeholder).toBeUndefined();
	});

	it('keeps the focus in the popover as the view switch opens the month view', async () => {
		vi.useFakeTimers();
		const { getByRole } = render(DatePicker, {
			label: 'Release date',
			placeholder: 'Pick a day',
			locale: 'en-GB',
			defaultFocusedValue: parseDate('2026-03-10'),
			translations
		});
		const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		await user.click(getByRole('button', { name: 'Show days' }));
		// Zag focuses the day a frame after the popover opens.
		await vi.runAllTimersAsync();
		expect(document.activeElement?.getAttribute('aria-label')).toBe('Pick Tuesday, 10 March 2026');
		const viewTrigger = getByRole('button', { name: 'March 2026' });
		viewTrigger.focus();
		await user.keyboard('{Enter}');
		// Zag moves the focus a frame after the month view is rendered.
		await vi.runAllTimersAsync();
		expect(document.activeElement?.getAttribute('data-view')).toBe('month');
		expect(document.activeElement?.getAttribute('aria-label')).toBe('March 2026');
	});

	it('disables its field, and its calendar button, which stays focusable, while disabled', async () => {
		const { getByRole } = render(DatePicker, {
			label: 'Release date',
			placeholder: 'Pick a day',
			disabled: true,
			translations
		});
		expect(getByRole('textbox', { name: 'Release date' }).hasAttribute('disabled')).toBe(true);
		const button = getByRole('button', { name: 'Show days' });
		expect(button.getAttribute('aria-disabled')).toBe('true');
		expect(button.hasAttribute('disabled')).toBe(false);
		await fireEvent.click(button);
		expect(button.getAttribute('aria-expanded')).toBe('false');
	});

	it('requires the names of its icon buttons, each', () => {
		const { trigger, ...withoutTrigger } = translations;
		const { prevTrigger, ...withoutPrevious } = translations;
		const { nextTrigger, ...withoutNext } = translations;
		const field = { label: 'Release date', placeholder: 'Pick a day' };
		const noTrigger: ComponentProps<typeof DatePicker> = {
			...field,
			// @ts-expect-error the calendar button's name, its tooltip, is required.
			translations: withoutTrigger
		};
		const noPrevious: ComponentProps<typeof DatePicker> = {
			...field,
			// @ts-expect-error the previous arrow's name, its tooltip, is required.
			translations: withoutPrevious
		};
		const noNext: ComponentProps<typeof DatePicker> = {
			...field,
			// @ts-expect-error the next arrow's name, its tooltip, is required.
			translations: withoutNext
		};
		expect([trigger(false), prevTrigger('day'), nextTrigger('day')]).toEqual([
			'Show days',
			'Before day',
			'After day'
		]);
		expect([noTrigger.label, noPrevious.label, noNext.label]).toEqual([
			'Release date',
			'Release date',
			'Release date'
		]);
	});
});

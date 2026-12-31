<!--
@component
The calendar's three views (days, months, years) and their controls, shared by `Calendar` and the
popover of `DatePicker`; rendered inside Ark's `DatePicker.Content`, whose state it shows. The day
view always shows six weeks (the root sets `fixedWeeks`), and the month and year views take exactly
its size, so the calendar never changes size as the user moves between them. The month and year
views are drawn while they show only: Ark rebuilds every cell on each move of the focus. Its cells follow
`--cell-size`, which the root sets, and get narrower in a root of a limited width (the popover's, at most the window's). The previous and next buttons, `default` icon buttons, and the
view switch are medium controls (30 px). The previous and next buttons show their accessible name
in a tooltip too, and stay focusable while they are off (at `min` or `max`, or in a disabled
picker); the view switch is named by what it shows, the visible month, year or decade (WCAG
2.5.3), and Ark describes what it does. Each view's table is named by the same text (Ark would
name the year view's by its own "2020 - 2029", not `visibleRange`'s). In a range, the days between
its ends are filled, as one band per week. While the picker is disabled, its days and the view
switch are dimmed and disabled, and the weekday headers dimmed with them. The keyboard focus draws
the control ring around a button or a cell, a focused cell raised over its neighbours so the range
band never covers it.
-->
<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { DatePicker, type DatePickerRootProps } from '@ark-ui/svelte';
	import type { DatePickerDateView } from '@ark-ui/svelte/date-picker';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { focusableDisabled } from '#lib/focus/focusable-disabled.js';
	import MingcuteLeftLine from '~icons/mingcute/left-line';
	import MingcuteRightLine from '~icons/mingcute/right-line';
	import { iconButtonVariants } from '../button/button-variants';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import type { CalendarTriggerIds } from './trigger-ids';

	let {
		ids,
		translations,
		tableRoleDescription,
		visibleRange
	}: {
		/** The ids of the previous and next buttons, the root's own (`calendarTriggerIds`). */
		ids: CalendarTriggerIds;
		/** The names of the previous and next buttons, as the root has them. */
		translations: Required<
			Pick<NonNullable<DatePickerRootProps['translations']>, 'prevTrigger' | 'nextTrigger'>
		>;
		/** The role the table of each view is announced as, such as "calendar month" for `day`. */
		tableRoleDescription: (view: DatePickerDateView) => string;
		/**
		 * The view switch's text when the view spans several months or years, such as the year
		 * view's decade, from the first and the last, such as `${start} – ${end}`.
		 */
		visibleRange: (start: string, end: string) => string;
	} = $props();

	/** The view switch's text: the visible month, year or decade. */
	function rangeText({ start, end }: { start: string; end: string }): string {
		return !end || end === start ? start : visibleRange(start, end);
	}

	const cellClass = cn(
		'hit-area inline-flex items-center justify-center',
		'h-(--cell-size) w-full',
		'whitespace-nowrap font-normal text-sm text-fg leading-none',
		'rounded-lg border border-transparent',
		'hover:bg-hover hover:text-fg',
		'data-today:after:absolute data-today:after:bottom-1 data-today:after:left-1/2 data-today:after:size-1 data-today:after:-translate-x-1/2 data-today:after:rounded-full data-today:after:bg-primary data-today:data-selected:after:bg-background',
		focusRing.control,
		'focus-visible:relative focus-visible:z-1',
		'data-in-range:bg-primary-subtle',
		'data-disabled:pointer-events-none data-disabled:opacity-50',
		'data-unavailable:pointer-events-none data-unavailable:line-through data-unavailable:opacity-50',
		'data-selected:bg-primary! data-selected:text-on-primary!'
	);

	// A range is one band per week: square between its ends, rounded at its ends and at the edges
	// of a week. The rounding selectors carry one more attribute or element than the squaring one,
	// so they win over it whatever their order in the stylesheet.
	const dayCellClass = cn(
		cellClass,
		'data-in-range:rounded-none',
		'data-in-range:data-range-start:rounded-s-lg data-in-range:data-hover-range-start:rounded-s-lg',
		'data-in-range:data-range-end:rounded-e-lg data-in-range:data-hover-range-end:rounded-e-lg',
		'[td:first-child>&]:rounded-s-lg [td:last-child>&]:rounded-e-lg'
	);

	// Every view has the day view's size (cells of --cell-size, which the root sets): seven cells
	// wide at most; the view control (a medium control), the gap under it (gap-1) and seven rows (the
	// weekday names and six weeks) of a cell and its top margin (mt-1) high.
	const viewClass =
		'flex h-[calc(var(--spacing-control-md)+var(--spacing)*8+var(--cell-size)*7)] w-[calc(var(--cell-size)*7)] max-w-full flex-col gap-1';

	// The month and year grids stretch their rows and cells over that size, four to a row (the
	// columns Ark's arrow keys move by in those views, and the grid-cols-4 of their rows).
	const gridColumns = 4;
</script>

<!-- A previous or next button from Ark's props. Where Ark disables it natively (at `min` or `max`,
     or in a disabled picker), it stays focusable instead: the focus stays on it, and its tooltip
     still names it. -->
{#snippet navButton(arkProps: HTMLButtonAttributes, direction: 'previous' | 'next')}
	{@const { disabled, ...attributes } = arkProps}
	<button
		{...attributes}
		{...focusableDisabled(Boolean(disabled))}
		class={iconButtonVariants({ variant: 'default', disabled: Boolean(disabled) })}
		data-slot={direction === 'previous' ? 'calendar-previous-trigger' : 'calendar-next-trigger'}
	>
		{#if direction === 'previous'}
			<MingcuteLeftLine aria-hidden="true" />
		{:else}
			<MingcuteRightLine aria-hidden="true" />
		{/if}
	</button>
{/snippet}

{#snippet viewControl(view: DatePickerDateView)}
	<DatePicker.ViewControl
		class="relative flex h-auto w-full items-center gap-1.5"
		data-slot="calendar-view-control"
	>
		<Tooltip content={translations.prevTrigger(view)} triggerId={ids.prevTrigger(view)}>
			{#snippet trigger(props)}
				<DatePicker.PrevTrigger {...props}>
					{#snippet asChild(arkProps)}
						{@render navButton(arkProps(), 'previous')}
					{/snippet}
				</DatePicker.PrevTrigger>
			{/snippet}
		</Tooltip>
		<DatePicker.Context>
			{#snippet render(api)}
				<!-- Ark disables it in the widest view too, which has nowhere to switch to: only a
				     disabled picker dims it. -->
				<DatePicker.ViewTrigger
					class={cn(
						'h-control-md flex-1 rounded-lg px-2 text-sm font-medium transition-colors enabled:hover:bg-hover enabled:hover:text-fg',
						focusRing.control,
						api().disabled && 'opacity-50'
					)}
					data-slot="calendar-view-trigger"
				>
					{rangeText(api().visibleRangeText)}
				</DatePicker.ViewTrigger>
			{/snippet}
		</DatePicker.Context>
		<Tooltip content={translations.nextTrigger(view)} triggerId={ids.nextTrigger(view)}>
			{#snippet trigger(props)}
				<DatePicker.NextTrigger {...props}>
					{#snippet asChild(arkProps)}
						{@render navButton(arkProps(), 'next')}
					{/snippet}
				</DatePicker.NextTrigger>
			{/snippet}
		</Tooltip>
	</DatePicker.ViewControl>
{/snippet}

{#snippet grid(
	view: 'month' | 'year',
	cells: { label: string; value: number }[][],
	disabled: boolean,
	label: string
)}
	<DatePicker.Table
		class="flex w-full flex-1 border-collapse flex-col"
		aria-label={label}
		aria-roledescription={tableRoleDescription(view)}
		data-slot="calendar-table"
	>
		<DatePicker.TableBody class="flex flex-1 flex-col gap-1 pt-1">
			{#each cells as row (row[0].value)}
				<DatePicker.TableRow class="grid w-full flex-1 grid-cols-4 gap-1">
					{#each row as cell (cell.value)}
						<DatePicker.TableCell class="relative text-center" value={cell.value}>
							<!-- Ark marks a month or a year disabled only outside min and max, not while
							     the whole picker is. -->
							<DatePicker.TableCellTrigger
								class={cn(cellClass, 'h-full')}
								aria-disabled={disabled || undefined}
								data-disabled={disabled || undefined}
							>
								{cell.label}
							</DatePicker.TableCellTrigger>
						</DatePicker.TableCell>
					{/each}
				</DatePicker.TableRow>
			{/each}
		</DatePicker.TableBody>
	</DatePicker.Table>
{/snippet}

<DatePicker.View view="day" class={viewClass} data-slot="calendar-view">
	{@render viewControl('day')}
	<DatePicker.Context>
		{#snippet render(api)}
			<DatePicker.Table
				class="group w-full border-collapse"
				aria-label={rangeText(api().visibleRangeText)}
				aria-roledescription={tableRoleDescription('day')}
				data-slot="calendar-table"
			>
				<DatePicker.TableHead data-slot="calendar-table-head">
					<DatePicker.TableRow class="mt-1 flex w-full" data-slot="calendar-table-row">
						{#each api().weekDays as weekDay (weekDay.long)}
							<DatePicker.TableHeader
								class={cn(
									'flex h-(--cell-size) w-full items-center justify-center rounded-lg text-xs font-medium text-faint',
									api().disabled && 'opacity-50'
								)}
								data-slot="calendar-table-header"
							>
								{weekDay.narrow}
							</DatePicker.TableHeader>
						{/each}
					</DatePicker.TableRow>
				</DatePicker.TableHead>
				<DatePicker.TableBody data-slot="calendar-table-body">
					{#each api().weeks as week (week[0].toString())}
						<DatePicker.TableRow class="mt-1 flex w-full" data-slot="calendar-table-row">
							{#each week as day (day.toString())}
								<!-- Ark leaves the days enabled while the whole picker is disabled. -->
								<DatePicker.TableCell
									class="relative h-(--cell-size) w-full text-center"
									data-slot="calendar-table-cell"
									value={day}
									disabled={api().disabled}
								>
									<DatePicker.TableCellTrigger
										class={dayCellClass}
										data-slot="calendar-table-cell-trigger"
									>
										{day.day}
									</DatePicker.TableCellTrigger>
								</DatePicker.TableCell>
							{/each}
						</DatePicker.TableRow>
					{/each}
				</DatePicker.TableBody>
			</DatePicker.Table>
		{/snippet}
	</DatePicker.Context>
</DatePicker.View>

<DatePicker.Context>
	{#snippet render(api)}
		<DatePicker.View view="month" class={viewClass} data-slot="calendar-month-view">
			{#if api().view === 'month'}
				{@render viewControl('month')}
				{@render grid(
					'month',
					api().getMonthsGrid({ columns: gridColumns, format: 'short' }),
					api().disabled,
					rangeText(api().visibleRangeText)
				)}
			{/if}
		</DatePicker.View>

		<DatePicker.View view="year" class={viewClass} data-slot="calendar-year-view">
			{#if api().view === 'year'}
				{@render viewControl('year')}
				{@render grid(
					'year',
					api().getYearsGrid({ columns: gridColumns }),
					api().disabled,
					rangeText(api().visibleRangeText)
				)}
			{/if}
		</DatePicker.View>
	{/snippet}
</DatePicker.Context>

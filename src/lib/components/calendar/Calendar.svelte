<!--
@component
A month calendar to pick a date or a range, inline (Ark DatePicker without its field);
`translations`, required, name it and its controls (the previous and next buttons show their name
in a tooltip too), give the role the table of each view is announced as, and write the decade the
year view shows. The day view always shows six weeks, and the month and year views take exactly
its size, so the calendar never changes size as the user moves between them. Its size follows
`--cell-size` (36 px by default), which the app can set through `class`, such as
`[--cell-size:--spacing(8)]`; with a limited width, such as `max-w-full`, its cells get narrower to fit it. The view switch hands the keyboard focus to the view it opens.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { DatePicker, type DatePickerRootProps } from '@ark-ui/svelte';
	import type { DatePickerDateView } from '@ark-ui/svelte/date-picker';
	import { cn } from '#lib/utils.js';
	import CalendarViews from './CalendarViews.svelte';
	import { calendarTriggerIds } from './trigger-ids';

	let {
		class: className = '',
		translations,
		ids: appIds,
		...rest
	}: {
		/** Classes merged onto the calendar. */
		class?: string;
		/**
		 * The accessible names Ark gives the calendar (`content`) and its controls: each day
		 * (`dayCell(state)`, from its formatted `valueText`) and the previous and next buttons; the
		 * description of the view switch (`viewTrigger(view, nextView)`, what it does, such as
		 * "show the month view": its name is the month, year or decade it shows); the role the
		 * table of each view is announced as (`tableRoleDescription(view)`, such as "calendar
		 * month" for `day`); and the year view's decade (`visibleRange(start, end)`, such as
		 * `${start} – ${end}`).
		 */
		translations: Required<
			Pick<
				NonNullable<DatePickerRootProps['translations']>,
				'content' | 'dayCell' | 'prevTrigger' | 'nextTrigger' | 'viewTrigger'
			>
		> & {
			tableRoleDescription: (view: DatePickerDateView) => string;
			visibleRange: (start: string, end: string) => string;
		};
		/** Ark's `ids`, merged with the ids the kit gives the buttons it adds a tooltip to, which win. */
		ids?: ComponentProps<typeof DatePicker.Root>['ids'];
		/**
		 * Other props of Ark's `DatePicker.Root`: `value` and `onValueChange`, `selectionMode`
		 * (`single`, `multiple` or `range`), `locale`.
		 */
		[key: string]: unknown;
	} = $props();

	const { tableRoleDescription, visibleRange, ...arkTranslations } = $derived(translations);
	const componentId = $props.id();
	const ids = calendarTriggerIds(componentId);
</script>

<DatePicker.Root
	class={cn(
		'w-fit [--cell-size:--spacing(9)] touch:[--cell-size:var(--spacing-touch-target)]',
		className
	)}
	data-slot="calendar"
	inline
	fixedWeeks
	ids={{ ...appIds, ...ids }}
	translations={arkTranslations}
	{...rest}
>
	<!-- Ark hands the focus to the view the view switch opens inside its content only. -->
	<DatePicker.Content class="outline-none" data-slot="calendar-content">
		<CalendarViews {ids} translations={arkTranslations} {tableRoleDescription} {visibleRange} />
	</DatePicker.Content>
</DatePicker.Root>

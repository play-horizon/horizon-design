<!--
@component
A date field with a calendar popover (Ark DatePicker), the field drawn as every field of the kit
(`fieldVariants`) at its `size`. `label` names the field; `placeholder` and
`translations` (the names of the controls, which the calendar button shows in a tooltip too, and
the roles the popover and its tables are announced as) are passed in. The calendar opens from its
button, the ghost icon button at the field's end, as far from its end as from its top and bottom
(22, 26 or 30 px at `sm`, `md` and `lg`); `openOnClick` opens it as soon as the field is
pressed too. The popover's calendar is `Calendar`'s: six weeks, and month and year views of the
same size. In a window too short for it, the calendar scrolls, and follows the keyboard's focus; in one too narrow, its cells get narrower.
Disabled, the field and its button are dimmed; the button stays focusable (`aria-disabled`), so its
tooltip still names it.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import { DatePicker, type DatePickerRootProps } from '@ark-ui/svelte';
	import type {
		DatePickerDateView,
		DatePickerValueChangeDetails,
		DateValue
	} from '@ark-ui/svelte/date-picker';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import OverlayPortal from '#lib/overlay/OverlayPortal.svelte';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { cn } from '#lib/utils.js';
	import { focusableDisabled } from '#lib/focus/focusable-disabled.js';
	import { overlayPositioning, type OverlayPositioning } from '#lib/overlay/positioning.js';
	import { iconButtonVariants, type ButtonSize } from '../button/button-variants';
	import { fieldVariants } from '../input/field-variants.js';
	import type { FieldSize } from '../input/sizes.js';
	import MingcuteCalendarLine from '~icons/mingcute/calendar-line';
	import CalendarViews from '../calendar/CalendarViews.svelte';
	import { calendarTriggerIds } from '../calendar/trigger-ids';
	import Tooltip from '../tooltip/Tooltip.svelte';

	// Each size's calendar button, its inset from the field's end (the gap above and below it), and
	// the field's end padding, which keeps the typed date clear of it.
	const triggerSizes: Record<FieldSize, { button: ButtonSize; inset: string; padding: string }> = {
		sm: { button: 'xs', inset: 'right-0.5', padding: 'pr-7' },
		md: { button: 'sm', inset: 'right-0.5', padding: 'pr-8' },
		lg: { button: 'md', inset: 'right-1.25', padding: 'pr-10' }
	};

	let {
		class: className = '',
		size = 'md',
		label,
		placeholder,
		value = $bindable(),
		onValueChange,
		openOnClick = false,
		translations,
		ids: appIds,
		positioning,
		...rest
	}: {
		/** Classes merged onto the root. */
		class?: string;
		/** The field's height, radius, padding and text size, and its calendar button's size. */
		size?: FieldSize;
		/** The field's visible label, which names it, such as "Release date". */
		label: string;
		/**
		 * The text shown while no date is chosen, such as the date format the field reads ("dd/mm/yyyy"),
		 * translated: without it, Ark would show its own English `mm/dd/yyyy`.
		 */
		placeholder: string;
		/** The chosen dates (bindable); when unset, `defaultValue` gives the first ones. */
		value?: DateValue[];
		/** Called with the new dates when they change. */
		onValueChange?: (details: DatePickerValueChangeDetails) => void;
		/**
		 * Opens the calendar as soon as the field is pressed, not only from the calendar button; the
		 * field keeps the focus, so typing a date starts at once.
		 */
		openOnClick?: boolean;
		/**
		 * The accessible names Ark gives the controls: the calendar button (`trigger(open)`), the
		 * popover (`content`), each day (`dayCell(state)`, from its formatted `valueText`) and the
		 * previous and next buttons; the description of the view switch (`viewTrigger(view,
		 * nextView)`, what it does, such as "show the month view": its name is the month, year or
		 * decade it shows); the roles the popover (`contentRoleDescription`, such as "date
		 * picker") and the table of each view (`tableRoleDescription(view)`, such as "calendar
		 * month" for `day`) are announced as; and the year view's decade (`visibleRange(start,
		 * end)`, such as `${start} – ${end}`).
		 */
		translations: Required<
			Pick<
				NonNullable<DatePickerRootProps['translations']>,
				'trigger' | 'content' | 'dayCell' | 'prevTrigger' | 'nextTrigger' | 'viewTrigger'
			>
		> & {
			contentRoleDescription: string;
			tableRoleDescription: (view: DatePickerDateView) => string;
			visibleRange: (start: string, end: string) => string;
		};
		/** Ark's `ids`, merged with the ids the kit gives the buttons it adds a tooltip to, which win. */
		ids?: ComponentProps<typeof DatePicker.Root>['ids'];
		/**
		 * Ark's positioning options, over the kit's; the overlay stays clear of the edges the app
		 * reserves (`--overlay-inset-top` and the other three) whatever they are.
		 */
		positioning?: OverlayPositioning;
		/**
		 * Other props of Ark's `DatePicker.Root`: `selectionMode` (`single`, `multiple` or
		 * `range`), `locale`, `min` and `max`. `lazyMount` is on unless set to `false`: the calendar is
		 * created as it first opens, not with the page.
		 */
		[key: string]: unknown;
	} = $props();

	const { contentRoleDescription, tableRoleDescription, visibleRange, ...arkTranslations } =
		$derived(translations);

	// The ids of the buttons that have a tooltip, shared by Ark's date picker and the tooltips,
	// which both find them by id.
	const componentId = $props.id();
	const triggerId = `${componentId}-trigger`;
	const ids = calendarTriggerIds(componentId);

	const environment = useEnvironmentContext();
	const triggerSizing = $derived(triggerSizes[size]);

	/** The calendar's padding, kept between its edge and the focused day, in pixels. */
	const edgeGap = 12;

	/**
	 * Scrolls the calendar to what the keyboard focuses in it, since Ark moves the focus without
	 * scrolling: as the focus moves, and as the calendar takes its height, which comes after the first
	 * focus. Only the calendar scrolls: `scrollIntoView` would also scroll the page to a calendar that
	 * isn't placed yet. What the pointer focuses stays under it: choosing a range's end, Ark focuses
	 * each day the pointer moves over.
	 */
	const revealFocus: Attachment<HTMLElement> = (calendar) => {
		let isPointerUsed = false;
		function reveal() {
			const focused = calendar.querySelector(':focus-visible')?.getBoundingClientRect();
			if (!focused) return;
			const { top, bottom } = calendar.getBoundingClientRect();
			if (focused.top < top + edgeGap) {
				calendar.scrollTop += focused.top - top - edgeGap;
			} else if (focused.bottom > bottom - edgeGap) {
				calendar.scrollTop += focused.bottom - bottom + edgeGap;
			}
		}
		const resizeObserver = new ResizeObserver(reveal);
		resizeObserver.observe(calendar);
		const usePointer = () => (isPointerUsed = true);
		const stopListening = [
			on(calendar, 'pointerdown', usePointer, { capture: true }),
			on(calendar, 'pointermove', usePointer, { capture: true }),
			on(calendar, 'keydown', () => (isPointerUsed = false), { capture: true }),
			on(calendar, 'focusin', () => {
				if (!isPointerUsed) reveal();
			})
		];
		return () => {
			resizeObserver.disconnect();
			for (const stop of stopListening) stop();
		};
	};
</script>

<DatePicker.Root
	class={cn('flex flex-col gap-1.5', className)}
	data-slot="date-picker"
	{value}
	{openOnClick}
	fixedWeeks
	ids={{ ...appIds, trigger: triggerId, ...ids }}
	translations={arkTranslations}
	onValueChange={(details) => {
		value = details.value;
		onValueChange?.(details);
	}}
	lazyMount
	positioning={overlayPositioning(positioning, () => environment().getDocument())}
	{...rest}
>
	<DatePicker.Label class="text-sm font-medium text-fg">{label}</DatePicker.Label>
	<DatePicker.Control class="relative flex items-center">
		<DatePicker.Input
			class={fieldVariants({ size, className: triggerSizing.padding })}
			{placeholder}
		/>
		<DatePicker.Context>
			{#snippet render(api)}
				<Tooltip content={arkTranslations.trigger(api().open)} {triggerId}>
					{#snippet trigger(props)}
						<!-- Disabled, it stays focusable, so its tooltip still names it. -->
						<DatePicker.Trigger
							{...mergeProps(props, focusableDisabled(api().disabled))}
							class={iconButtonVariants({
								size: triggerSizing.button,
								disabled: api().disabled,
								className: ['absolute top-1/2 -translate-y-1/2', triggerSizing.inset]
							})}
							data-slot="date-picker-trigger"
						>
							<MingcuteCalendarLine aria-hidden="true" />
						</DatePicker.Trigger>
					{/snippet}
				</Tooltip>
			{/snippet}
		</DatePicker.Context>
	</DatePicker.Control>
	<OverlayPortal>
		<DatePicker.Positioner>
			<DatePicker.Content
				aria-roledescription={contentRoleDescription}
				class="z-80 max-h-(--available-height) w-fit max-w-(--available-width) overflow-y-auto rounded-xl border border-border bg-raised p-3 shadow-lg outline-none [--cell-size:--spacing(9)] data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in touch:[--cell-size:var(--spacing-touch-target)]"
				data-slot="date-picker-content"
				{@attach revealFocus}
			>
				<CalendarViews {ids} translations={arkTranslations} {tableRoleDescription} {visibleRange} />
			</DatePicker.Content>
		</DatePicker.Positioner>
	</OverlayPortal>
</DatePicker.Root>

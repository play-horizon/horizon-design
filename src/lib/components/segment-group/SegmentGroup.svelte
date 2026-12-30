<!--
@component
A segmented control (Ark SegmentGroup) for one choice among a few, such as a view switch: with the
`default` variant, a sunken track whose chosen segment is raised (the look of every segmented track
of the kit); with `solid`, a softer track whose segments are all as wide as the widest, the chosen one
filled in the text's colour, for the main choice of a page; with `underline`, a row of labels with a
bar under the chosen one, for switching between the views of a page (render the view of `value` below
it). It is a row;
`orientation="vertical"` makes it a column, with the bar of `underline` on its left edge, and
`aria-orientation` says which, as drawn (the arrow keys move between its radios either way). The
raised segment or the bar slides to the chosen segment. `value` binds the chosen segment; without
it, Ark's `defaultValue` sets the first one. Name the group with an `aria-label`. Every segment has
a `label`, with an `icon` before it if given; an `iconOnly` segment shows its icon alone, with
`label` as its tooltip and its accessible name. A row is as high as a control of its `size` (26, 30
or 40 px), and so is each segment of a column, less the track's inset, outside the touch density;
the `default` track is rounded as a `Button` of that size, its segments sit 3 px inside its border
(4 px at `lg`), and the raised segment follows the same curve. Under the touch density, every
segment is a touch target. The group is as wide as its segments in any layout, a flex column or a
grid included (and a column no taller than its segments); `class="w-full"` stretches it, the
segments staying at its start (those of a `solid` row fill it) and the line of `underline` running its
whole width, and `flex-1`
gives it what is left of a row. A segment turned off (its own `disabled`, or the group's) is dimmed
and can't be chosen, but stays focusable, the arrow keys reaching it, so its tooltip still names it.
`itemEnd` draws something small after a segment's label (an `AvatarStack`, a `Badge`), or after the
icon of an `iconOnly` one, which is then as wide as both. For several choices, use `ToggleGroup`.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import type { HTMLAttributes } from 'svelte/elements';
	import { SegmentGroup, type SegmentGroupValueChangeDetails } from '@ark-ui/svelte';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { windowOf } from '#lib/own-window.js';
	import { cn } from '#lib/utils.js';
	import { focusableDisabled } from '#lib/focus/focusable-disabled.js';
	import { segmentedTrack } from '#lib/segmented-track/segmented-track.js';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import type { SegmentItem } from './segment-item';

	/**
	 * Per size: a row's height (a control's), and the segments' text and icons. The `default`
	 * variant's padding, radii and segment heights are the segmented track's of the same size.
	 */
	const sizes = {
		sm: { height: 'h-control-sm', segment: 'px-2 text-xs [&_svg]:size-3.5' },
		md: { height: 'h-control-md', segment: 'px-3 text-sm [&_svg]:size-4' },
		lg: { height: 'h-control-lg', segment: 'px-4 text-base [&_svg]:size-4.5' }
	} as const;

	let {
		items = [],
		class: className = '',
		size = 'md',
		variant = 'default',
		orientation = 'horizontal',
		value = $bindable(),
		onValueChange,
		disabled = false,
		itemEnd,
		ids: appIds,
		...rest
	}: {
		/** The segments, in order. */
		items?: SegmentItem[];
		/** Classes added to the track. */
		class?: string;
		/**
		 * A row's height (a control's: 26, 30 or 40 px), or a column segment's, and the segments'
		 * text size.
		 */
		size?: 'sm' | 'md' | 'lg';
		/** A raised segment on a sunken track, a filled one on a soft track, or a bar under the label. */
		variant?: 'default' | 'solid' | 'underline';
		/** A row (`horizontal`) or a column (`vertical`), which `aria-orientation` says too. */
		orientation?: 'horizontal' | 'vertical';
		/** The chosen segment's value; `null` when none is. */
		value?: string | null;
		/** Called on every change of the value, after `value` is updated. */
		onValueChange?: (details: SegmentGroupValueChangeDetails) => void;
		/** Turns every segment off, each staying focusable. */
		disabled?: boolean;
		/**
		 * Something small about a segment (an `AvatarStack`, a `Badge`), inside it after its label,
		 * or after its icon when it is `iconOnly`; a segment it draws nothing for stays as it is. Its
		 * icons take the size of the segment's.
		 *
		 * To look at only, not for controls: a click on it chooses the segment. It isn't part of the
		 * segment's accessible name.
		 */
		itemEnd?: Snippet<[SegmentItem]>;
		/** Ark's `ids`, merged with the ids the kit gives the segments it adds a tooltip to, which win. */
		ids?: ComponentProps<typeof SegmentGroup.Root>['ids'];
		/** Other props of Ark's `SegmentGroup.Root`. */
		[key: string]: unknown;
	} = $props();

	// The segments' ids, shared by Ark's segment group and the tooltips of icon-only segments,
	// which both find them by id.
	const componentId = $props.id();
	const itemId = (value: string) => `${componentId}-item-${value}`;
	const vertical = $derived(orientation === 'vertical');
	/** Whether a segment shows its icon alone, as wide as it is high: not in a solid row, all as wide. */
	const isSquare = (item: SegmentItem) => item.iconOnly && (variant !== 'solid' || vertical);

	/** The indicator's start as Ark sets it, once, as the value changes. */
	const arkStart = { left: 'var(--left)', top: 'var(--top)' };
	/** The indicator's start: the chosen segment's, measured by `placesIndicator`. */
	let start = $state.raw(arkStart);

	/**
	 * Measures where the chosen segment starts each time something may have moved it: the segments,
	 * the choice, the orientation or the app's props of the group change (its classes, its `dir`), or
	 * a segment or the group changes size (a segment that grows with its `itemEnd` moves the ones
	 * after it). Ark, observing the chosen segment's size
	 * alone, misses the moves. An observer also reports each element it starts observing, before the
	 * page is painted, so the indicator never shows out of place.
	 */
	const placesIndicator: Attachment<HTMLElement> = (group) => {
		void [items.map(({ value, iconOnly }) => [value, iconOnly]), value, orientation];
		void [className, { ...rest }];
		const segments = [
			...group.querySelectorAll<HTMLElement>(':scope > [data-slot=segment-group-item]')
		];
		const sizes = new (windowOf(group).ResizeObserver)(() => {
			const chosen = segments.find((segment) => segment.dataset.state === 'checked');
			start = chosen ? { left: `${chosen.offsetLeft}px`, top: `${chosen.offsetTop}px` } : arkStart;
		});
		for (const element of [group, ...segments]) sizes.observe(element, { box: 'border-box' });
		return () => sizes.disconnect();
	};

	/**
	 * The indicator's place, from the chosen segment's box that Ark sets (--left, --top, --width,
	 * --height), its start as measured: the whole box for a segment raised or filled;
	 * for the underline's bar, the box's extent along the group (Ark sets that start edge too), on the
	 * border the bar sits on, the bottom of a row or the left of a column (its classes).
	 */
	const indicatorStyle = $derived(
		variant !== 'underline'
			? `left: ${start.left}; top: ${start.top}; width: var(--width); height: var(--height);`
			: vertical
				? `top: ${start.top}; height: var(--height);`
				: `left: ${start.left}; width: var(--width);`
	);
</script>

<!-- A segment's radio is a hidden input inside it: the tooltip's handlers listen on the segment
     for `focusin` and `focusout`, which the focus of the input reaches. Ark would disable a
     segment's radio natively, out of the Tab order and the arrow keys' reach; it isn't told, so the
     radio stays focusable, its tooltip still naming it. The segment, which holds the radio, stops
     the clicks on either (an arrow key clicks the radio it reaches), which puts the chosen radio
     back. Its radios are never natively disabled; while the group is off, they belong to a form
     no element has (`form`) under a name of their own (`name`), so none is sent with the app's
     form, as a disabled field isn't, and they stay one group for the arrow keys (radios of one
     name and one form owner, none here) that no other radio joins. A single segment that is off
     stays in the group's form, the arrow keys' group: chosen through `value`, it is sent. -->
{#snippet segment(item: SegmentItem, tooltip: HTMLAttributes<HTMLElement>)}
	{@const off = disabled || Boolean(item.disabled)}
	<SegmentGroup.Item
		{...mergeProps(tooltip, focusableDisabled(off))}
		value={item.value}
		class={cn(
			'hit-area relative z-10 flex cursor-pointer items-center justify-center gap-1.5 font-medium whitespace-nowrap text-muted transition-colors outline-none not-aria-disabled:hover:text-fg aria-disabled:cursor-not-allowed aria-disabled:opacity-50 data-focus-visible:ring-[length:var(--focus-ring-width)] data-focus-visible:ring-primary-strong data-focus-visible:ring-offset-[length:var(--focus-ring-offset)] data-focus-visible:ring-offset-background data-[state=checked]:text-fg focus-lift:data-focus-visible:[scale:var(--focus-lift-scale)] touch:min-w-touch-target',
			sizes[size].segment,
			vertical &&
				(variant === 'underline' ? sizes[size].height : segmentedTrack.sizes[size].segmentHeight),
			vertical && 'touch:min-h-touch-target',
			vertical && variant === 'underline' && 'justify-start',
			isSquare(item) && 'aspect-square px-0',
			isSquare(item) && itemEnd && 'has-[>[data-slot=segment-group-item-end]:not(:empty)]:px-1.5',
			variant === 'underline' ? 'rounded-md' : segmentedTrack.sizes[size].segment,
			// Until it is hydrated (`data-ssr`), the chosen segment fills itself: Ark hides the indicator.
			variant === 'solid' &&
				'text-fg-2 data-[state=checked]:text-background data-[state=checked]:not-aria-disabled:hover:text-background data-ssr:data-[state=checked]:bg-fg'
		)}
		data-slot="segment-group-item"
	>
		{@render item.icon?.()}
		<SegmentGroup.ItemText class={item.iconOnly ? 'sr-only' : undefined}>
			{item.label}
		</SegmentGroup.ItemText>
		{#if itemEnd}
			<span
				class="flex shrink-0 items-center gap-1 empty:hidden"
				data-slot="segment-group-item-end"
			>
				{@render itemEnd(item)}
			</span>
		{/if}
		<SegmentGroup.ItemControl class="sr-only" />
		<SegmentGroup.ItemHiddenInput aria-disabled={off || undefined} />
	</SegmentGroup.Item>
{/snippet}

<SegmentGroup.Root
	{@attach placesIndicator}
	class={cn(
		'relative inline-flex w-fit items-stretch',
		vertical ? 'h-fit flex-col' : sizes[size].height,
		variant === 'default' && [segmentedTrack.track, segmentedTrack.sizes[size].track],
		variant === 'solid' && [
			'border border-transparent bg-hover',
			!vertical && 'inline-grid auto-cols-fr grid-flow-col',
			segmentedTrack.sizes[size].track
		],
		variant === 'underline' && ['gap-1 border-border', vertical ? 'border-l' : 'border-b'],
		className
	)}
	data-slot="segment-group"
	data-variant={variant}
	aria-disabled={disabled || undefined}
	ids={{ ...appIds, item: itemId }}
	{value}
	onValueChange={(details) => {
		value = details.value;
		onValueChange?.(details);
	}}
	{...rest}
	{orientation}
	name={disabled ? `${componentId}-off` : (rest.name as string | undefined)}
	form={disabled ? `${componentId}-off` : (rest.form as string | undefined)}
>
	<!-- Ark moves the indicator to the chosen segment as the value changes, with its own inline
	     transition, which reads the duration and the easing from the variables set here (none under
	     reduced motion). -->
	<SegmentGroup.Indicator
		class={cn(
			'absolute [--transition-duration:200ms] [--transition-timing-function:var(--ease-standard)] motion-reduce:[--transition-duration:0ms]',
			variant === 'default' && [segmentedTrack.raised, segmentedTrack.sizes[size].segment],
			variant === 'solid' && ['bg-fg', segmentedTrack.sizes[size].segment],
			variant === 'underline' && [
				'rounded-full bg-primary',
				vertical ? '-left-px w-0.5' : '-bottom-px h-0.5'
			]
		)}
		style={indicatorStyle}
		data-slot="segment-group-indicator"
	/>
	{#each items as item (item.value)}
		{#if item.iconOnly}
			<Tooltip content={item.label} triggerId={itemId(item.value)}>
				{#snippet trigger(props)}
					{@render segment(item, props)}
				{/snippet}
			</Tooltip>
		{:else}
			{@render segment(item, {})}
		{/if}
	{/each}
</SegmentGroup.Root>

<!--
@component
A segmented control (Ark SegmentGroup) for one choice among a few, such as a view switch: with the
`default` variant, a sunken track whose chosen segment is raised (the look of every segmented track
of the kit); with `underline`, a row of labels with a bar under the chosen one, for switching
between the views of a page (render the view of `value` below it). The raised segment or the bar
slides to the chosen segment. `value` binds the chosen segment; without it, Ark's `defaultValue`
sets the first one. Name the group with an `aria-label`. Every segment has a `label`, with an
`icon` before it if given; an `iconOnly` segment shows its icon alone, with `label` as its tooltip
and its accessible name. The track is as high as a control of its `size` (26, 30 or 40 px); the
`default` track is rounded as a `Button` of that size, and the raised segment inside it follows the
same curve. A segment turned off (its own `disabled`, or the group's) is dimmed and can't be
chosen, but stays focusable, the arrow keys reaching it, so its tooltip still names it. For several
choices, use `ToggleGroup`.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { SegmentGroup, type SegmentGroupValueChangeDetails } from '@ark-ui/svelte';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { cn } from '#lib/utils.js';
	import { focusableDisabled } from '#lib/focus/focusable-disabled.js';
	import { segmentedTrack } from '#lib/segmented-track/segmented-track.js';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import type { SegmentItem } from './segment-item';

	/**
	 * Per size: the track's height, the segments' text and icons, then the `default` variant's
	 * radii. The track's radius is `Button`'s at that size; the raised segment sits 3 px inside it
	 * (the track's border and padding), so its radius is 3 px smaller and both curves stay
	 * concentric.
	 */
	const sizes = {
		sm: {
			track: 'h-control-sm',
			segment: 'px-2 text-xs [&_svg]:size-3.5',
			trackRadius: 'rounded-md',
			segmentRadius: 'rounded-[calc(var(--radius-md)-3px)]'
		},
		md: {
			track: 'h-control-md',
			segment: 'px-3 text-sm [&_svg]:size-4',
			trackRadius: 'rounded-lg',
			segmentRadius: 'rounded-[calc(var(--radius-lg)-3px)]'
		},
		lg: {
			track: 'h-control-lg',
			segment: 'px-4 text-base [&_svg]:size-4.5',
			trackRadius: 'rounded-lg',
			segmentRadius: 'rounded-[calc(var(--radius-lg)-3px)]'
		}
	} as const;

	let {
		items = [],
		class: className = '',
		size = 'md',
		variant = 'default',
		value = $bindable(),
		onValueChange,
		disabled = false,
		ids: appIds,
		...rest
	}: {
		/** The segments, in order. */
		items?: SegmentItem[];
		/** Classes added to the track. */
		class?: string;
		/** The track's height (a control's: 26, 30 or 40 px) and the segments' text size. */
		size?: 'sm' | 'md' | 'lg';
		/** A raised segment on a sunken track, or a bar under the chosen label. */
		variant?: 'default' | 'underline';
		/** The chosen segment's value; `null` when none is. */
		value?: string | null;
		/** Called on every change of the value, after `value` is updated. */
		onValueChange?: (details: SegmentGroupValueChangeDetails) => void;
		/** Turns every segment off, each staying focusable. */
		disabled?: boolean;
		/** Ark's `ids`, merged with the ids the kit gives the segments it adds a tooltip to, which win. */
		ids?: ComponentProps<typeof SegmentGroup.Root>['ids'];
		/** Other props of Ark's `SegmentGroup.Root`. */
		[key: string]: unknown;
	} = $props();

	// The segments' ids, shared by Ark's segment group and the tooltips of icon-only segments,
	// which both find them by id.
	const componentId = $props.id();
	const itemId = (value: string) => `${componentId}-item-${value}`;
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
			'relative z-10 flex cursor-pointer items-center justify-center gap-1.5 font-medium whitespace-nowrap text-muted transition-colors outline-none not-aria-disabled:hover:text-fg aria-disabled:cursor-not-allowed aria-disabled:opacity-50 data-focus-visible:ring-[length:var(--focus-ring-width)] data-focus-visible:ring-primary data-focus-visible:ring-offset-[length:var(--focus-ring-offset)] data-focus-visible:ring-offset-background data-[state=checked]:text-fg focus-lift:data-focus-visible:[scale:var(--focus-lift-scale)]',
			sizes[size].segment,
			item.iconOnly && 'aspect-square px-0',
			variant === 'default' ? sizes[size].segmentRadius : 'rounded-md'
		)}
		data-slot="segment-group-item"
	>
		{@render item.icon?.()}
		<SegmentGroup.ItemText class={item.iconOnly ? 'sr-only' : undefined}>
			{item.label}
		</SegmentGroup.ItemText>
		<SegmentGroup.ItemControl class="sr-only" />
		<SegmentGroup.ItemHiddenInput aria-disabled={off || undefined} />
	</SegmentGroup.Item>
{/snippet}

<SegmentGroup.Root
	class={cn(
		'relative inline-flex items-stretch',
		sizes[size].track,
		variant === 'default'
			? cn(segmentedTrack.track, sizes[size].trackRadius)
			: 'gap-1 border-b border-border',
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
	name={disabled ? `${componentId}-off` : (rest.name as string | undefined)}
	form={disabled ? `${componentId}-off` : (rest.form as string | undefined)}
>
	<!-- Ark sets the chosen segment's box as --left, --top, --width and --height, and moves the
	     indicator there as the value changes, with its own inline transition, which reads the duration
	     and the easing from the variables set here (none under reduced motion). The underline's bar
	     takes only the box's left and width, and sits on the bottom border (Ark sets `top`
	     itself, which `top: auto` undoes). -->
	<SegmentGroup.Indicator
		class={cn(
			'absolute [--transition-duration:200ms] [--transition-timing-function:var(--ease-standard)] motion-reduce:[--transition-duration:0ms]',
			variant === 'default'
				? cn(segmentedTrack.raised, sizes[size].segmentRadius)
				: '-bottom-px h-0.5 rounded-full bg-primary'
		)}
		style={variant === 'default'
			? 'left: var(--left); top: var(--top); width: var(--width); height: var(--height);'
			: 'left: var(--left); width: var(--width); top: auto;'}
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

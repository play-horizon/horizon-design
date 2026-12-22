<!--
@component
A row of toggles of which several can be pressed at once (Ark ToggleGroup), such as a text's bold,
italic and underline; `value` binds the pressed items' values. Each pressed item is raised on a
sunken track, the look of every segmented track of the kit; for one choice among a few, use
`SegmentGroup`. Name the group with an `aria-label`. Every item has a `label`, with an `icon` before
it if given; an `iconOnly` item shows its icon alone, with `label` as its tooltip and its accessible
name. A row is as high as an `md` control (30 px), rounded as a `Button` of that size, and a raised
item inside it follows the same curve; a column's items are as high as a row's outside the touch
density. The group is as wide as its items in any layout, a flex column or a grid included;
`class="w-full"` stretches it. An item turned off (its own `disabled`, or the group's) is dimmed and
refuses presses but stays focusable, the arrow keys reaching it, so its tooltip still names it. The
arrow keys Left and Right move along the row; `orientation="vertical"` stacks the items in a column,
which Up and Down move along (under the touch density, each item is then a touch target high, so
their targets don't overlap).
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { ToggleGroup } from '@ark-ui/svelte';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { focusableDisabled } from '#lib/focus/focusable-disabled.js';
	import { segmentedTrack } from '#lib/segmented-track/segmented-track.js';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import type { ToggleGroupItem } from './toggle-group-item';

	let {
		items = [],
		class: className = '',
		value = $bindable([]),
		orientation = 'horizontal',
		disabled = false,
		ids: appIds,
		...rest
	}: {
		/** The toggles, in order. */
		items?: ToggleGroupItem[];
		/** Turns every item off, each staying focusable. */
		disabled?: boolean;
		/** Classes merged onto Ark's `ToggleGroup.Root`. */
		class?: string;
		/** The pressed items' values (bindable). */
		value?: string[];
		/** A row (`horizontal`, its arrow keys Left and Right) or a column (`vertical`, Up and Down). */
		orientation?: 'horizontal' | 'vertical';
		/** Ark's `ids`, merged with the ids the kit gives the items it adds a tooltip to, which win. */
		ids?: ComponentProps<typeof ToggleGroup.Root>['ids'];
		/** Not taken: several items can always be pressed; for one choice, use `SegmentGroup`. */
		multiple?: never;
		/** Other props of Ark's `ToggleGroup.Root`, such as `aria-label` or `onValueChange`. */
		[key: string]: unknown;
	} = $props();

	// The items' ids, shared by Ark's toggle group and the tooltips of icon-only items, which both
	// find them by id.
	const componentId = $props.id();
	const itemId = (value: string) => `${componentId}-item-${value}`;
</script>

{#snippet toggle(item: ToggleGroupItem, tooltip: HTMLAttributes<HTMLElement>)}
	<!-- The track's height less its border and padding (2 × 4 px). -->
	<!-- Ark would disable an item natively, out of the Tab order and the arrow keys' reach; it isn't
	     told, so the item stays focusable, its tooltip still naming it, and refuses its clicks. -->
	<ToggleGroup.Item
		{...mergeProps(tooltip, focusableDisabled(disabled || Boolean(item.disabled)))}
		value={item.value}
		aria-label={item.iconOnly ? item.label : undefined}
		class={cn(
			'hit-area relative inline-flex h-5.5 items-center justify-center gap-1.5 px-3 text-sm font-medium whitespace-nowrap text-muted transition-colors not-aria-disabled:hover:text-fg aria-disabled:cursor-not-allowed aria-disabled:opacity-50 data-[state=on]:text-fg touch:min-w-touch-target [&_svg]:size-4',
			segmentedTrack.sizes.md.segment,
			segmentedTrack.raisedWhenOn,
			focusRing.control,
			orientation === 'vertical' && 'touch:min-h-touch-target',
			item.iconOnly && 'aspect-square px-0'
		)}
		data-slot="toggle-group-item"
	>
		{@render item.icon?.()}
		{#if !item.iconOnly}{item.label}{/if}
	</ToggleGroup.Item>
{/snippet}

<ToggleGroup.Root
	class={cn(
		'inline-flex w-fit items-stretch',
		orientation === 'vertical' ? 'h-fit flex-col' : 'h-control-md',
		segmentedTrack.track,
		segmentedTrack.sizes.md.track,
		className
	)}
	data-slot="toggle-group"
	aria-disabled={disabled || undefined}
	bind:value
	ids={{ ...appIds, item: itemId }}
	{...rest}
	{orientation}
	multiple
>
	{#each items as item (item.value)}
		{#if item.iconOnly}
			<Tooltip content={item.label} triggerId={itemId(item.value)}>
				{#snippet trigger(props)}
					{@render toggle(item, props)}
				{/snippet}
			</Tooltip>
		{:else}
			{@render toggle(item, {})}
		{/if}
	{/each}
</ToggleGroup.Root>

<!--
@component
One item of a `Menu` (or of a `ContextMenu`, which draws its items with it): its visible content,
such as an icon and its label, or an icon alone (`icon`) named by `label`, its accessible name and
its tooltip, shown under the pointer and while the keyboard highlights the item. The highlighted
item takes the hover fill, with the kit's focus ring inside it while the keyboard moves it. A label
too long for the menu's width wraps onto more lines.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Menu } from '@ark-ui/svelte';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import { cn } from '#lib/utils.js';
	import { highlightRing } from '#lib/focus/highlight-ring.js';
	import Tooltip from '../tooltip/Tooltip.svelte';

	/** What the item shows: its visible content, or an icon named by its label. */
	type Content =
		| {
				/** The item's visible content, such as an icon and its label. */
				children: Snippet;
				icon?: never;
				label?: never;
		  }
		| {
				children?: never;
				/** The item's icon, `aria-hidden`, shown alone. */
				icon: Snippet;
				/** The icon's action, translated, such as "Like": its accessible name and its tooltip. */
				label: string;
		  };

	let {
		class: className = '',
		children,
		icon,
		label,
		value,
		...rest
	}: Content & {
		/** Classes merged onto the item. */
		class?: string;
		/** The item's id, which the menu's `onSelect` reports. */
		value: string;
		/** Other props of Ark's `Menu.Item`, such as `disabled` or `onSelect`. */
		[key: string]: unknown;
	} = $props();

	/** Whether the pointer is over the icon item, whose tooltip then shows as hovered tooltips do. */
	let pointerOver = $state(false);
</script>

<Menu.Item
	{value}
	class={cn(
		'relative flex min-h-7.5 cursor-default items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors outline-none hover:bg-hover hover:text-fg data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-hover data-highlighted:text-fg touch:min-h-touch-target [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
		highlightRing,
		icon && 'justify-center',
		className
	)}
	data-slot="menu-item"
	{...rest}
>
	{#snippet asChild(itemProps)}
		{@const props = itemProps()}
		{#if icon && label}
			<!-- The tooltip finds the item by the id Ark gives it. The menu keeps the focus on itself
			     and points at the highlighted item, which never takes the focus: the tooltip shows
			     while the keyboard highlights the item, and under the pointer after its delay. -->
			<Tooltip
				content={label}
				triggerId={props.id ?? undefined}
				positioning={{ placement: 'right' }}
				open={(props['data-highlighted'] !== undefined && !pointerOver) || undefined}
			>
				{#snippet trigger(tooltipProps)}
					<div
						{...mergeProps(tooltipProps, props, {
							onpointerenter: () => (pointerOver = true),
							onpointerleave: () => (pointerOver = false)
						})}
						aria-label={label}
					>
						{@render icon()}
					</div>
				{/snippet}
			</Tooltip>
		{:else}
			<div {...props}>
				{@render children?.()}
			</div>
		{/if}
	{/snippet}
</Menu.Item>

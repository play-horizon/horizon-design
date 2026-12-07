<!--
@component
A list of options to choose one or several from (Ark Listbox), named by its `label`; `value`
binds the chosen options. The list sits in the page as a sunken, bordered box; the chosen options
are tinted primary beside their check, and the option under the pointer, or highlighted by the
keyboard, is lifted to the surface colour (the hover fill is the sunken colour in the light theme).
A horizontal `orientation` lays the options out in a row, and an option with `disabled` can't be
chosen. Keyboard focus shows as a ring on the highlighted option, never after a click. An option
shows its `icon` before its `label`; with `iconOnly`, every option has an icon and shows it alone,
its `label` then its accessible name and its tooltip (shown under the pointer, and while the
keyboard highlights it), and a chosen option is tinted with its icon primary, without a check.
-->
<script lang="ts" module>
	import type { Snippet } from 'svelte';

	/** One option of a `Listbox`. */
	export interface ListboxOption {
		/** Its text, translated: shown, or its name and tooltip when the list is `iconOnly`. */
		label: string;
		/** Its stable id, what `value` holds. */
		value: string;
		/** Whether it can't be chosen. */
		disabled?: boolean;
		/** An icon before its label, decorative (`aria-hidden`); the only content when `iconOnly`. */
		icon?: Snippet;
	}
</script>

<script lang="ts">
	import {
		Listbox,
		createListCollection,
		type ListboxHighlightChangeDetails,
		type ListboxValueChangeDetails
	} from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import MingcuteCheckLine from '~icons/mingcute/check-line';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import { optionStateClasses } from './option-classes.js';

	type Props = {
		/** Whether choosing the chosen option again unchooses it. */
		deselectable?: boolean;
		/** Classes merged onto the root. */
		class?: string;
		/** The visible label, which names the list. */
		label: string;
		/** The chosen options' values (bindable). */
		value?: string[];
		/** Called with the new choice when it changes. */
		onValueChange?: (details: ListboxValueChangeDetails<ListboxOption>) => void;
		/** Called with the newly highlighted option, when the keyboard moves the highlight. */
		onHighlightChange?: (details: ListboxHighlightChangeDetails<ListboxOption>) => void;
		/** Other props of Ark's `Listbox.Root`, such as `selectionMode="multiple"` or `disabled`. */
		[key: string]: unknown;
	} & (
		| {
				/** Shows each option's `label`, after its `icon` if it has one. */
				iconOnly?: false;
				/** The options, in the order shown. */
				items?: readonly ListboxOption[];
				/** Draws an option, instead of its `label`. */
				renderItem?: Snippet<[ListboxOption]>;
		  }
		| {
				/** Shows each option's `icon` alone, its `label` as its name and tooltip. */
				iconOnly: true;
				/** The options, in the order shown, each with its icon. */
				items: readonly (ListboxOption & { icon: Snippet })[];
				renderItem?: never;
		  }
	);

	let {
		deselectable,
		class: className = '',
		label,
		items = [],
		iconOnly = false,
		renderItem,
		value = $bindable([]),
		onValueChange,
		onHighlightChange,
		...rest
	}: Props = $props();

	const collection = $derived(createListCollection({ items }));

	// Each option is also its tooltip's trigger, so both find it by the same id; the list points at
	// the highlighted option by that id too.
	const id = $props.id();
	const itemId = (itemValue: string | number) => `${id}-item-${itemValue}`;
</script>

<Listbox.Root
	{collection}
	{deselectable}
	ids={{ item: itemId }}
	class={cn('flex flex-col gap-1.5', className)}
	data-slot="listbox"
	{value}
	onValueChange={(details) => {
		value = details.value;
		onValueChange?.(details);
	}}
	{onHighlightChange}
	{...rest}
>
	<Listbox.Label class="text-sm font-medium text-fg">{label}</Listbox.Label>
	<!-- Ark focuses the list on a click, which Chrome takes for keyboard focus: the list draws no
	     ring, and Ark highlights an option only under keyboard focus, which shows it. -->
	<Listbox.Content
		class="max-h-60 overflow-auto rounded-xl border border-border bg-sunken p-1 outline-none data-[orientation=horizontal]:flex data-[orientation=horizontal]:gap-1"
	>
		{#each items as item (item.value)}
			{#if iconOnly}
				<!-- Ark keeps the highlighted value after a click and after the list loses the focus; its
				     item state counts the highlight only under keyboard focus, so the tooltip follows that. -->
				<Listbox.Context>
					{#snippet render(listbox)}
						<Tooltip
							content={item.label}
							triggerId={itemId(item.value)}
							open={listbox().getItemState({ item }).highlighted || undefined}
						>
							{#snippet trigger(props)}
								<Listbox.Item
									{...props}
									{item}
									aria-label={item.label}
									class={cn(
										'hit-area relative flex size-control-md items-center justify-center rounded-lg text-fg-2 transition-colors hover:bg-surface data-highlighted:ring-[length:var(--focus-ring-width)] data-highlighted:ring-primary data-highlighted:ring-inset data-[state=checked]:text-primary [&_svg]:size-4',
										optionStateClasses,
										'data-highlighted:bg-surface'
									)}
									data-slot="listbox-item"
								>
									{@render item.icon?.()}
								</Listbox.Item>
							{/snippet}
						</Tooltip>
					{/snippet}
				</Listbox.Context>
			{:else}
				<Listbox.Item
					{item}
					class={cn(
						'hit-area relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-fg transition-colors hover:bg-surface data-highlighted:ring-[length:var(--focus-ring-width)] data-highlighted:ring-primary data-highlighted:ring-inset touch:min-h-touch-target touch:min-w-touch-target [&_svg]:size-4 [&_svg]:shrink-0',
						optionStateClasses,
						'data-highlighted:bg-surface'
					)}
					data-slot="listbox-item"
				>
					{@render item.icon?.()}
					<Listbox.ItemText>
						{#if renderItem}
							{@render renderItem(item)}
						{:else}
							{item.label}
						{/if}
					</Listbox.ItemText>
					<Listbox.ItemIndicator class="ml-auto">
						<MingcuteCheckLine class="text-primary" aria-hidden="true" />
					</Listbox.ItemIndicator>
				</Listbox.Item>
			{/if}
		{/each}
	</Listbox.Content>
</Listbox.Root>

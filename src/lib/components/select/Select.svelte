<!--
@component
A select field with a dropdown list of options (Ark Select), the field drawn as every field of the
kit (`fieldVariants`) at its `size`; `value` binds the chosen values (without it, Ark's
`defaultValue` sets the first ones) and `placeholder` shows while none is chosen. `label`,
required, names the field; `hideLabel` keeps it for assistive technology only. Ark's `invalid`
turns the field's border danger. In the list, the chosen options are tinted primary beside their
check, and the highlighted option (under the pointer or the keyboard) takes the hover fill.
A value or placeholder too long for the field is cut short with an ellipsis, without widening
what holds the field; the list is at most 28rem wide (long options wrap), and scrolls when it is
taller than the room the viewport leaves; it zooms in from the field. `itemEnd` draws something
small at the end of an option's row (an `AvatarStack`, a `Badge`), before the check.
Closed with the pointer, the list gives the focus back to the field without a focus ring; closed
with the keyboard, with one.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		Select,
		createListCollection,
		type SelectOpenChangeDetails,
		type SelectValueChangeDetails
	} from '@ark-ui/svelte';
	import { Portal } from '@ark-ui/svelte/portal';
	import MingcuteDownLine from '~icons/mingcute/down-line';
	import MingcuteCheckLine from '~icons/mingcute/check-line';
	import { cn } from '#lib/utils.js';
	import { QuietFocusReturn } from '#lib/focus/quiet-focus-return.js';
	import { fieldVariants } from '../input/field-variants.js';
	import type { FieldSize } from '../input/sizes.js';
	import { optionStateClasses } from '../listbox/option-classes.js';
	import type { SelectItem } from './select-item';

	let {
		class: className = '',
		size = 'md',
		items = [],
		label,
		hideLabel = false,
		placeholder = '',
		triggerClass = '',
		contentClass = '',
		itemEnd,
		value = $bindable(),
		onValueChange,
		onOpenChange,
		...rest
	}: {
		/** Classes added to the root, around the label and the field. */
		class?: string;
		/** The field's height, radius, padding and text size. */
		size?: FieldSize;
		/** The options, in order. */
		items?: SelectItem[];
		/** The field's visible label, which names it. */
		label: string;
		/** Keeps `label` for assistive technology only, without showing it. */
		hideLabel?: boolean;
		/** The text shown while nothing is selected. */
		placeholder?: string;
		/** Classes added to the field's button. */
		triggerClass?: string;
		/** Classes added to the dropdown list. */
		contentClass?: string;
		/**
		 * Something small about an option (an `AvatarStack`, a `Badge`), at the end of its row in the
		 * list, after its text and before the check; an option it draws nothing for stays as it is.
		 *
		 * To look at only, not for controls: a click on it chooses the option. It isn't part of the
		 * option's accessible name, nor of the text the field shows.
		 */
		itemEnd?: Snippet<[SelectItem]>;
		/** The chosen options' values (one, unless Ark's `multiple` is set). */
		value?: string[];
		/** Called on every change of the value, after `value` is updated. */
		onValueChange?: (details: SelectValueChangeDetails<SelectItem>) => void;
		/** Called with the new state when the list opens or closes. */
		onOpenChange?: (details: SelectOpenChangeDetails) => void;
		/** Other props of Ark's `Select.Root`. */
		[key: string]: unknown;
	} = $props();

	const componentId = $props.id();
	const collection = $derived(createListCollection({ items }));

	const focusReturn = new QuietFocusReturn();
</script>

<svelte:document
	onpointerdowncapture={focusReturn.onpointerdown}
	onkeydowncapture={focusReturn.onkeydown}
	onfocusincapture={focusReturn.onfocusin}
/>

<Select.Root
	{collection}
	{value}
	onValueChange={(details) => {
		value = details.value;
		onValueChange?.(details);
	}}
	onOpenChange={(details) => {
		if (!details.open) focusReturn.arm();
		onOpenChange?.(details);
	}}
	class={cn('flex min-w-0 flex-col gap-1.5', className)}
	{...rest}
>
	<Select.Label class={cn('text-sm font-medium', hideLabel && 'sr-only')} data-slot="select-label">
		{label}
	</Select.Label>
	<Select.Control class="isolate">
		<Select.Trigger
			class={fieldVariants({
				size,
				className: ['justify-between data-placeholder-shown:text-muted', triggerClass]
			})}
			data-slot="select-trigger"
		>
			<Select.ValueText {placeholder} class="min-w-0 truncate" />
			<Select.Indicator>
				<MingcuteDownLine class="size-4 text-muted" aria-hidden="true" />
			</Select.Indicator>
		</Select.Trigger>
	</Select.Control>
	<Portal>
		<Select.Positioner>
			<Select.Content
				class={cn(
					'z-80 max-h-(--available-height) max-w-[min(var(--available-width),28rem)] min-w-(--reference-width) origin-(--transform-origin) overflow-y-auto rounded-xl border border-border bg-raised p-1 text-fg shadow-lg outline-none data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in',
					contentClass
				)}
				data-slot="select-content"
			>
				{#each items as item, index (item.value)}
					{@const textId = itemEnd ? `${componentId}-text-${index}` : undefined}
					<!-- An option is named by its content: with an `itemEnd`, by its text alone. -->
					<Select.Item
						{item}
						aria-labelledby={textId}
						class={cn(
							'relative flex w-full cursor-default items-center rounded-lg py-1.5 pr-8 pl-2 text-sm text-fg transition-colors outline-none touch:min-h-touch-target',
							optionStateClasses
						)}
						data-slot="select-item"
					>
						<span class="absolute right-2 flex size-3.5 items-center justify-center">
							<Select.ItemIndicator>
								<MingcuteCheckLine class="size-4 text-primary" aria-hidden="true" />
							</Select.ItemIndicator>
						</span>
						<Select.ItemText id={textId} class="min-w-0 wrap-break-word">
							{item.label}
						</Select.ItemText>
						{#if itemEnd}
							<span
								class="ml-auto flex shrink-0 items-center gap-1 pl-2 empty:hidden"
								data-slot="select-item-end"
							>
								{@render itemEnd(item)}
							</span>
						{/if}
					</Select.Item>
				{/each}
			</Select.Content>
		</Select.Positioner>
	</Portal>
	<Select.HiddenSelect />
</Select.Root>

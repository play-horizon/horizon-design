<!--
@component
A select field with a dropdown list of options (Ark Select), the field drawn as every field of the
kit (`fieldVariants`) at its `size`; `value` binds the chosen values (without it, Ark's
`defaultValue` sets the first ones) and `placeholder` shows while none is chosen. `label`,
required, names the field; `hideLabel` keeps it for assistive technology only; `description` is a
help text under the field, which describes it. Ark's `invalid` turns the field's border danger. In
the list, the chosen options are tinted primary beside their check, and the highlighted option (under
the pointer or the keyboard) takes the hover fill, with the kit's focus ring inside it while the
keyboard moves it.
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
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import OverlayPortal from '#lib/overlay/OverlayPortal.svelte';
	import MingcuteDownLine from '~icons/mingcute/down-line';
	import { cn } from '#lib/utils.js';
	import { QuietFocusReturn } from '#lib/focus/quiet-focus-return.js';
	import { overlayPositioning, type OverlayPositioning } from '#lib/overlay/positioning.js';
	import { useDescribedBy } from '../field/described-by.js';
	import { fieldVariants } from '../input/field-variants.js';
	import type { FieldSize } from '../input/sizes.js';
	import SelectOption from './SelectOption.svelte';
	import type { SelectItem } from './select-item';

	let {
		class: className = '',
		size = 'md',
		items = [],
		label,
		hideLabel = false,
		description,
		placeholder = '',
		triggerClass = '',
		contentClass = '',
		itemEnd,
		value = $bindable(),
		onValueChange,
		onOpenChange,
		positioning,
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
		/** A help text under the field, which describes it to assistive technology. */
		description?: string;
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
		/**
		 * Ark's positioning options, over the kit's; the overlay stays clear of the edges the app
		 * reserves (`--overlay-inset-top` and the other three) whatever they are.
		 */
		positioning?: OverlayPositioning;
		/**
		 * Other props of Ark's `Select.Root`. `lazyMount` is on unless set to `false`: the list is
		 * created as it first opens, not with the page.
		 */
		[key: string]: unknown;
	} = $props();

	const componentId = $props.id();
	const descriptionId = `${componentId}-description`;
	const describedBy = useDescribedBy(() => (description ? descriptionId : undefined));
	const collection = $derived(createListCollection({ items }));

	const environment = useEnvironmentContext();
	const focusReturn = new QuietFocusReturn();
	$effect(() => focusReturn.listen(environment().getDocument()));
</script>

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
	class={cn('relative flex min-w-0 flex-col gap-1.5', className)}
	lazyMount
	positioning={overlayPositioning(positioning, () => environment().getDocument())}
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
			aria-describedby={describedBy()}
			data-slot="select-trigger"
		>
			<Select.ValueText {placeholder} class="min-w-0 truncate" />
			<Select.Indicator>
				<MingcuteDownLine class="size-4 text-muted" aria-hidden="true" />
			</Select.Indicator>
		</Select.Trigger>
	</Select.Control>
	{#if description}
		<p id={descriptionId} class="text-xs text-muted" data-slot="select-description">
			{description}
		</p>
	{/if}
	<OverlayPortal>
		<Select.Positioner>
			<Select.Content
				class={cn(
					'group/options z-80 max-h-(--available-height) max-w-[min(var(--available-width),28rem)] min-w-(--reference-width) origin-(--transform-origin) overflow-y-auto rounded-xl border border-border bg-raised p-1 text-fg shadow-lg outline-none data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in',
					contentClass
				)}
				data-keyboard-modality={focusReturn.keyboard || undefined}
				onpointermove={focusReturn.onpointermove}
				data-slot="select-content"
			>
				{#each items as item, index (item.value)}
					<!-- An option is named by its content: with an `itemEnd`, by its text alone. -->
					<SelectOption
						{item}
						textId={itemEnd ? `${componentId}-text-${index}` : undefined}
						{itemEnd}
					/>
				{/each}
			</Select.Content>
		</Select.Positioner>
	</OverlayPortal>
	<Select.HiddenSelect />
</Select.Root>

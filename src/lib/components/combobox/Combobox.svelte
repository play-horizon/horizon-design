<!--
@component
A text field that filters a list of options to choose from (Ark Combobox), drawn as every field of
the kit (`fieldVariants`) at its `size`: typing keeps the options whose label contains the text,
ignoring case and accents, and `emptyText` shows when none does. `label`, required, names the field,
and Ark `translations` name the open button (`triggerLabel`, also its tooltip). `openOnClick` opens
the options as soon as the field is pressed. Ark announces the number of matching options to screen
readers only when `translations` gives the messages (`resultsCount`, `noResults`, `loading`): it has
no English of its own to fall back on here. On Apple devices, where screen readers don't read the
highlighted option (the one the keyboard or the pointer moved to, or the chosen one when the options
open), Ark announces it: by its label alone, unless `translations` gives `highlightedItem`, which
then says in the app's language that the option is already chosen. Ark's `invalid` turns the field's
border danger and `disabled` dims it; the list scrolls when it is taller than the room the viewport
leaves, and zooms in from the field. In the list, the chosen options are tinted primary beside their
check, and the highlighted option (under the pointer or the keyboard) takes the hover fill, with the
kit's focus ring inside it while the keyboard moves it.
-->
<script lang="ts">
	import { onMount, untrack, type ComponentProps } from 'svelte';
	import {
		Combobox,
		createListCollection,
		useFilter,
		type ComboboxInputValueChangeDetails,
		type ComboboxRootProps
	} from '@ark-ui/svelte';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import OverlayPortal from '#lib/overlay/OverlayPortal.svelte';
	import { cn } from '#lib/utils.js';
	import { LastInput } from '#lib/focus/last-input.svelte.js';
	import { overlayPositioning, type OverlayPositioning } from '#lib/overlay/positioning.js';
	import MingcuteDownLine from '~icons/mingcute/down-line';
	import { fieldVariants } from '../input/field-variants.js';
	import type { FieldSize } from '../input/sizes.js';
	import { handFocusToMachine } from '../input/focused-before-hydration.js';
	import { textsTypedBeforeHydration } from '../input/typed-before-hydration.js';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import ComboboxOption from './ComboboxOption.svelte';

	// The open button sits as far from the end as the text from the start: the size's side padding.
	const triggerInsets: Record<FieldSize, string> = {
		sm: 'right-2',
		md: 'right-2.5',
		lg: 'right-3.5'
	};

	type ArkTranslations = NonNullable<
		ComboboxRootProps<{ label: string; value: string }>['translations']
	>;

	let {
		size = 'md',
		items = [],
		label,
		placeholder = '',
		emptyText,
		openOnClick = false,
		onInputValueChange,
		translations,
		class: className = '',
		ids: appIds,
		defaultInputValue,
		positioning,
		...rest
	}: {
		/** The field's height, radius, padding and text size. */
		size?: FieldSize;
		/** The options: the text shown and the value chosen, unique. */
		items?: Array<{ label: string; value: string }>;
		/** The field's visible label, which names it, such as "Framework". */
		label: string;
		/** The field's placeholder, such as "Search…". */
		placeholder?: string;
		/** Shown when no option matches, such as "No results found." */
		emptyText: string;
		/**
		 * Opens the options as soon as the field is pressed, not only once the user types or from
		 * the open button; the field keeps the focus, so typing to search starts at once.
		 */
		openOnClick?: boolean;
		/** Called with the field's text when it changes. */
		onInputValueChange?: (details: ComboboxInputValueChangeDetails) => void;
		/**
		 * `triggerLabel` names the button that opens the options; `resultsCount`, `noResults` and
		 * `loading`, when given, are announced to screen readers as the options settle.
		 * `highlightedItem`, when given, makes the text announced on Apple devices for the
		 * highlighted option, from its `label` and whether it is `selected`, such as
		 * `({ label, selected }) => (selected ? `${label}, selected` : label)`; without it the label
		 * alone is announced, and an empty text announces nothing.
		 */
		translations: Required<Pick<ArkTranslations, 'triggerLabel'>> &
			Pick<ArkTranslations, 'resultsCount' | 'noResults' | 'loading' | 'highlightedItem'>;
		/** Classes merged onto the root. */
		class?: string;
		/** Ark's `ids`, merged with the ids the kit gives the buttons it adds a tooltip to, which win. */
		ids?: ComponentProps<typeof Combobox.Root>['ids'];
		/** The field's first text (Ark's), unless the user typed before the page hydrated. */
		defaultInputValue?: string;
		/**
		 * Ark's positioning options, over the kit's; the overlay stays clear of the edges the app
		 * reserves (`--overlay-inset-top` and the other three) whatever they are.
		 */
		positioning?: OverlayPositioning;
		/**
		 * Other props of Ark's `Combobox.Root`, such as `value`, `onValueChange` and `multiple`.
		 * `lazyMount` is on unless set to `false`: the list is created as it first opens, not with
		 * the page.
		 */
		[key: string]: unknown;
	} = $props();

	// Ark's announcements default to English: each stays silent unless `translations` gives it
	// (Ark takes an undefined message as its own English one), except the highlighted option's,
	// whose label is the app's own text: only Ark's English ", selected" is left out.
	const arkTranslations = $derived({
		triggerLabel: translations.triggerLabel,
		resultsCount: translations.resultsCount ?? (() => ''),
		noResults: translations.noResults ?? '',
		loading: translations.loading ?? '',
		highlightedItem: translations.highlightedItem ?? (({ label }: { label: string }) => label)
	});

	// The open button's id, shared by Ark's combobox and its tooltip, which both find it by id.
	const componentId = $props.id();
	const triggerId = `${componentId}-trigger`;

	// The text typed into the field before hydration is read once, as the component starts, and
	// kept: the machine starts from it, and it filters the options. A field whose text the app
	// controls (`inputValue`) shows the app's text instead, as a controlled field does.
	const hydrationKey = `${componentId}-input`;
	const typed = untrack(() =>
		rest.inputValue === undefined ? textsTypedBeforeHydration([hydrationKey])?.[0] : undefined
	);
	// A field the user focused before hydration is handed to the machine once it has started.
	onMount(() => handFocusToMachine([hydrationKey]));

	const filters = useFilter({ sensitivity: 'base' });
	let query = $state(typed ?? '');
	const matches = $derived(items.filter((item) => filters().contains(item.label, query)));
	const collection = $derived(createListCollection({ items: matches }));

	function changeInput(details: ComboboxInputValueChangeDetails) {
		// Choosing an option writes its label into the field: only typing filters, so the list
		// opens whole again after a choice.
		query = details.reason === 'input-change' ? details.inputValue : '';
		onInputValueChange?.(details);
	}

	const environment = useEnvironmentContext();
	const lastInput = new LastInput();
	$effect(() => lastInput.listen(environment().getDocument()));
</script>

<Combobox.Root
	{collection}
	{openOnClick}
	ids={{ ...appIds, trigger: triggerId }}
	onInputValueChange={changeInput}
	translations={arkTranslations}
	class={cn('flex flex-col gap-1.5', className)}
	data-slot="combobox"
	lazyMount
	positioning={overlayPositioning(positioning, () => environment().getDocument())}
	{...rest}
	defaultInputValue={typed ?? defaultInputValue}
>
	<Combobox.Label class="block text-sm font-medium text-fg" data-slot="combobox-label">
		{label}
	</Combobox.Label>
	<Combobox.Control class="relative">
		<Combobox.Input
			{placeholder}
			class={fieldVariants({ size, className: 'pr-8' })}
			data-slot="combobox-input"
			data-hydration-key={hydrationKey}
		/>
		<Tooltip content={translations.triggerLabel} {triggerId}>
			{#snippet trigger(props)}
				<Combobox.Trigger
					{...props}
					class={cn(
						'hit-area absolute top-1/2 -translate-y-1/2 text-muted transition-colors enabled:hover:text-fg disabled:opacity-50',
						triggerInsets[size]
					)}
				>
					<MingcuteDownLine class="size-4" aria-hidden="true" />
				</Combobox.Trigger>
			{/snippet}
		</Tooltip>
	</Combobox.Control>
	<OverlayPortal>
		<Combobox.Positioner>
			<Combobox.Content
				class="group/options z-80 max-h-(--available-height) min-w-32 origin-(--transform-origin) overflow-y-auto rounded-xl border border-border bg-raised p-1 text-fg shadow-lg outline-none data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in"
				data-keyboard-modality={lastInput.keyboard || undefined}
				onpointermove={lastInput.onpointermove}
				data-slot="combobox-content"
			>
				<Combobox.Empty class="px-2.5 py-4 text-center text-sm text-muted">
					{emptyText}
				</Combobox.Empty>
				{#each matches as item (item.value)}
					<ComboboxOption {item} />
				{/each}
			</Combobox.Content>
		</Combobox.Positioner>
	</OverlayPortal>
</Combobox.Root>

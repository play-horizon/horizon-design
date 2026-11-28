<!--
@component
A text field that filters a list of options to choose from (Ark Combobox): typing keeps the
options whose label contains the text, ignoring case and accents, and `emptyText` shows when none
does. `label`, required, names the field, and Ark `translations` name the open button
(`triggerLabel`, also its tooltip). `openOnClick` opens the options as soon as the field is pressed. Ark announces the number of matching options to screen readers only when
`translations` gives the messages (`resultsCount`, `noResults`, `loading`): it has no English of its
own to fall back on here. On Apple devices, where screen readers don't read the highlighted
option (the one the keyboard or the pointer moved to, or the chosen one when the options open),
Ark announces it: by its label alone, unless `translations` gives `highlightedItem`, which then
says in the app's language that the option is already chosen.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import {
		Combobox,
		createListCollection,
		useFilter,
		type ComboboxInputValueChangeDetails,
		type ComboboxRootProps
	} from '@ark-ui/svelte';
	import { Portal } from '@ark-ui/svelte/portal';
	import { cn } from '#lib/utils.js';
	import MingcuteSelectorVerticalLine from '~icons/mingcute/selector-vertical-line';
	import MingcuteCheckLine from '~icons/mingcute/check-line';
	import Tooltip from '../tooltip/Tooltip.svelte';

	type ArkTranslations = NonNullable<
		ComboboxRootProps<{ label: string; value: string }>['translations']
	>;

	let {
		items = [],
		label,
		placeholder = '',
		emptyText,
		openOnClick = false,
		onInputValueChange,
		translations,
		class: className = '',
		ids: appIds,
		...rest
	}: {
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
		/** Other props of Ark's `Combobox.Root`, such as `value`, `onValueChange` and `multiple`. */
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
	const uid = $props.id();
	const triggerId = `${uid}-trigger`;

	const filters = useFilter({ sensitivity: 'base' });
	let query = $state('');
	const matches = $derived(items.filter((item) => filters().contains(item.label, query)));
	const collection = $derived(createListCollection({ items: matches }));

	function changeInput(details: ComboboxInputValueChangeDetails) {
		// Choosing an option writes its label into the field: only typing filters, so the list
		// opens whole again after a choice.
		query = details.reason === 'input-change' ? details.inputValue : '';
		onInputValueChange?.(details);
	}
</script>

<Combobox.Root
	{collection}
	{openOnClick}
	ids={{ ...appIds, trigger: triggerId }}
	onInputValueChange={changeInput}
	translations={arkTranslations}
	class={cn('flex flex-col gap-1.5', className)}
	data-slot="combobox"
	{...rest}
>
	<Combobox.Label class="mb-1 block text-sm font-medium text-fg" data-slot="combobox-label">
		{label}
	</Combobox.Label>
	<Combobox.Control class="relative">
		<Combobox.Input
			{placeholder}
			class="flex h-8 w-full rounded-lg border border-border bg-sunken px-3 py-1 text-sm text-fg shadow-sm outline-none placeholder:text-muted focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary"
			data-slot="combobox-input"
		/>
		<Tooltip content={translations.triggerLabel} {triggerId}>
			{#snippet trigger(props)}
				<Combobox.Trigger
					{...props}
					class="absolute top-1/2 right-2 -translate-y-1/2 text-muted transition-colors hover:text-fg"
				>
					<MingcuteSelectorVerticalLine class="size-4" aria-hidden="true" />
				</Combobox.Trigger>
			{/snippet}
		</Tooltip>
	</Combobox.Control>
	<Portal>
		<Combobox.Positioner>
			<Combobox.Content
				class="z-50 min-w-32 overflow-hidden rounded-xl border border-border bg-raised p-1 text-fg shadow-lg outline-none data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in"
				data-slot="combobox-content"
			>
				<Combobox.Empty class="px-2.5 py-4 text-center text-sm text-muted">
					{emptyText}
				</Combobox.Empty>
				{#each matches as item (item.value)}
					<Combobox.Item
						{item}
						class="relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors hover:bg-hover data-highlighted:bg-hover data-highlighted:text-fg data-[state=checked]:bg-hover"
						data-slot="combobox-item"
					>
						<Combobox.ItemText>{item.label}</Combobox.ItemText>
						<Combobox.ItemIndicator class="ml-auto">
							<MingcuteCheckLine class="size-4" aria-hidden="true" />
						</Combobox.ItemIndicator>
					</Combobox.Item>
				{/each}
			</Combobox.Content>
		</Combobox.Positioner>
	</Portal>
</Combobox.Root>

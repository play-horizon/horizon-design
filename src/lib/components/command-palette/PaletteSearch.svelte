<!--
@component
The inside of the `CommandPalette`: the search field and the matching commands, an Ark combobox
(`useCombobox`) whose list is a `VirtualList`. Ark gives the field its combobox role and ARIA, and
drives the highlighted command from the keyboard (Up, Down, Home, End; Enter runs it) and the
pointer, skipping disabled commands; its `scrollToIndexFn` scrolls the virtual window, which keeps
the highlighted row rendered so `aria-activedescendant` always names an element. Escape is left to
the dialog (the combobox registers no dismissable layer of its own), so it closes the palette at
once. A press on the list is cancelled, so a click runs a command without taking the focus from
the field. A command is highlighted whenever one can be: the first enabled one when the search
changes, or when the one chosen is filtered out. It is tinted, with the kit's focus ring inside it
while the keys were used last. The line under the field turns primary, twice as
thick, while the field has the focus: the field's focus indicator, as a text field keeps one. The
rows are 30 px high, as menu items are (under the touch density, the rows and the field are
48 px high). The component is mounted each time the palette opens (the
dialog unmounts its content on close), so every opening starts with an empty search.
-->
<script lang="ts">
	import { createListCollection, useCombobox } from '@ark-ui/svelte/combobox';
	import { useFilter } from '@ark-ui/svelte/locale';
	import MingcuteSearchLine from '~icons/mingcute/search-line';
	import VirtualList from '../virtual-list/VirtualList.svelte';
	import { touchTargetPixels } from '#lib/density.svelte.js';
	import { cn } from '#lib/utils.js';
	import { highlightRing } from '#lib/focus/highlight-ring.js';
	import type { LastInput } from '#lib/focus/last-input.svelte.js';
	import Kbd from '../kbd/Kbd.svelte';
	import { createCommandSearch, type Command } from './filter';

	let {
		commands,
		onRun,
		label,
		placeholder,
		emptyText,
		lastInput
	}: {
		/** Every command the palette offers, filtered by the search. */
		commands: readonly Command[];
		/** Runs the chosen command, which closes the palette. */
		onRun: (command: Command) => void;
		/** The accessible name of the search field and of the list of results. */
		label: string;
		/** The search field's placeholder. */
		placeholder: string;
		/** The text shown, and announced, when no command matches. */
		emptyText: string;
		/** Whether the keys or the pointer were used last: the keys ring the highlighted command. */
		lastInput: LastInput;
	} = $props();

	const ROW_HEIGHT = 30;
	const componentId = $props.id();
	const filter = useFilter({ sensitivity: 'base' });
	let query = $state('');
	// The command the keyboard or the pointer moved to; null once Ark clears it (the search
	// changed), and then the first enabled command stands in for it.
	let chosen = $state<string | null>(null);
	let list = $state<VirtualList<Command>>();
	let searchElement = $state<HTMLElement>();
	// Under the touch density, a row is at least a touch target tall.
	const rowHeight = $derived(
		Math.max(ROW_HEIGHT, (searchElement && touchTargetPixels(searchElement)) ?? 0)
	);

	const search = $derived(createCommandSearch(commands));
	const results = $derived(search(query, filter()));
	const collection = $derived(
		createListCollection({
			items: results,
			itemToValue: (command) => command.id,
			itemToString: (command) => command.label,
			isItemDisabled: (command) => command.disabled === true
		})
	);
	const highlighted = $derived(
		chosen !== null && collection.has(chosen) ? chosen : collection.firstValue
	);

	const combobox = useCombobox(() => ({
		id: componentId,
		collection,
		open: results.length > 0,
		inputValue: query,
		// Ark scrolls the list back to its top as the search changes.
		onInputValueChange: (details) => (query = details.inputValue),
		highlightedValue: highlighted,
		onHighlightChange: (details) => (chosen = details.highlightedValue),
		// Choosing a command runs it; it never becomes a selected value (nor fills the field).
		value: [],
		onSelect: (details) => {
			const command = collection.find(details.itemValue);
			if (command) onRun(command);
		},
		closeOnSelect: false,
		selectionBehavior: 'preserve',
		loopFocus: false,
		// The dialog is the only dismissable layer: Escape closes it at once, and the list
		// collapsing when nothing matches must not dismiss it.
		disableLayer: true,
		scrollToIndexFn: ({ index }) => list?.scrollToIndex(index),
		// The palette announces its empty text itself, below; Ark's own announcements would be in
		// English. The highlighted command's needs no text here: Ark announces it, on Apple
		// devices, by its label alone, a command never being a selected value.
		translations: { resultsCount: () => '', noResults: '', loading: '' }
	}));

	// 26.25 rem, less where the edges the app reserves leave less room in a short window: the search
	// field and the space around the palette take 8 rem.
	const maxHeight =
		'max-h-[max(26.25rem-var(--overlay-inset-top)-var(--overlay-inset-bottom),min(26.25rem,100vh-8rem-var(--overlay-inset-top)-var(--overlay-inset-bottom)))]';
</script>

<div
	class="group/search"
	{@attach (element) => {
		searchElement = element;
	}}
>
	<div class="flex h-9 items-center gap-2 px-2.5 text-muted touch:h-touch-target [&_svg]:size-4">
		<MingcuteSearchLine aria-hidden="true" />
		<input
			{...combobox().getInputProps()}
			{placeholder}
			aria-label={label}
			class="min-w-0 flex-1 bg-transparent text-md text-fg outline-none placeholder:text-muted touch:self-stretch"
		/>
	</div>
	<!-- Scaled rather than resized, so the list below never moves. -->
	<div
		class="-mx-1.5 mt-0.5 mb-1.5 h-px bg-border transition-colors group-focus-within/search:scale-y-200 group-focus-within/search:bg-primary"
		data-slot="command-palette-search-line"
	></div>
</div>
<!-- Always in the page, so screen readers announce the text when it appears. -->
<div role="status">
	{#if results.length === 0}
		<p class="px-3 py-2 text-sm text-muted">{emptyText}</p>
	{/if}
</div>
<VirtualList
	bind:this={list}
	{...combobox().getContentProps()}
	items={results}
	itemHeight={rowHeight}
	key={(command) => command.id}
	keepIndex={collection.indexOf(highlighted)}
	aria-labelledby={undefined}
	aria-label={label}
	onmousedown={(event) => event.preventDefault()}
	data-keyboard-modality={lastInput.keyboard || undefined}
	onpointermove={lastInput.onpointermove}
	class={['group/options outline-none', maxHeight]}
	style="height: {Math.min(results.length * rowHeight, 420)}px"
>
	{#snippet row(command, index)}
		<div
			{...combobox().getItemProps({ item: command, persistFocus: true })}
			aria-posinset={index + 1}
			aria-setsize={results.length}
			class={cn(
				'flex h-full cursor-default items-center gap-2.5 rounded-md px-3 text-sm text-fg-2 data-disabled:opacity-50 data-highlighted:bg-primary-subtle data-highlighted:text-fg',
				highlightRing
			)}
		>
			<span class="min-w-0 truncate">{command.label}</span>
			{#if command.group}
				<span class="shrink-0 text-xs text-muted">{command.group}</span>
			{/if}
			{#if command.shortcut}
				<Kbd class="ml-auto">{command.shortcut}</Kbd>
			{/if}
		</div>
	{/snippet}
</VirtualList>

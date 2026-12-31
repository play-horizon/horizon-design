<!--
@component
The assets of a game editor as a grid of square pictures with their names under them: as many tiles
side by side as fit at `minTileSize`, sharing the width, and only the rows in view rendered, so any
number of items costs one screenful. The app draws each picture (`thumbnail`): an image, a kind's icon,
or the progress of what is still on its way; and `marks` over its top right corner. With
`layout="list"` each item is a line instead: its picture, small, its name, its marks, and what else the
app says of it (`details`).

The grid is a listbox, one tile chosen at a time (`selected` binds): a press of any button chooses a
tile, so a context menu around the grid acts on the one pressed, and so do the arrows, Page Up and Page
Down, Home and End. A double click or Enter opens the item (`onOpen`). A press beside the tiles
chooses none. The chosen tile stays rendered out of view. A name cut short shows whole in a tooltip,
under the pointer and, for the chosen tile, while the grid holds the keyboard's focus.

With `multiple`, several tiles can be chosen (`selection` binds their keys): Ctrl (Cmd on macOS) and a
press adds a tile or takes it off, Shift and a press or a moving key chooses all the tiles from the last
one chosen without Shift, Ctrl and a moving key goes to a tile without choosing it, Space adds it or
takes it off, and Ctrl+A chooses all. `selected` is then the tile the keys are on. A press on a chosen
tile keeps the others chosen, for a drag or a context menu of them all, and the click that ends it
chooses that one alone.

`tile` gives a tile attributes of the app's own: what makes it draggable, a `data-` attribute. Call
`reveal(key)` (through `bind:this`) to scroll to an item, such as one chosen elsewhere.
-->
<script lang="ts" generics="T">
	import { tick, type Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import Tooltip from '../../components/tooltip/Tooltip.svelte';
	import VirtualList from '../../components/virtual-list/VirtualList.svelte';
	import { windowOf } from '#lib/own-window.js';
	import { isApplePlatform } from '#lib/platform.js';
	import { isTextCut } from '../cut-text';
	import { gridLayout, sidePadding, tileAfterKey, tileGap } from './grid-layout';
	import { choiceModeOf, selectionAfter, type ChoiceMode } from './selection';

	let {
		class: className = '',
		items,
		keyOf,
		nameOf,
		label,
		thumbnail,
		marks,
		details,
		caption,
		tile,
		layout = 'grid',
		minTileSize = 84,
		selected = $bindable(null),
		onSelectedChange,
		multiple = false,
		selection = $bindable([]),
		onSelectionChange,
		onOpen
	}: {
		/** Classes merged onto the grid, which scrolls: give it a height. */
		class?: string;
		/** Every item, in order. */
		items: readonly T[];
		/** An item's stable, unique key. */
		keyOf: (item: T) => string;
		/** An item's name, shown under its picture. */
		nameOf: (item: T) => string;
		/** The grid's accessible name, such as "Assets". */
		label: string;
		/** Draws an item's picture, centred in its square, which clips it: 24 px wide in a list. */
		thumbnail: Snippet<[T]>;
		/**
		 * Small marks at the top right of an item's picture, or after its name in a list (an avatar, a
		 * lock), not controls.
		 */
		marks?: Snippet<[T]>;
		/** What else to say of an item at the end of its line, such as its kind: in a list only. */
		details?: Snippet<[T]>;
		/** A second line under an item's name, such as its kind, cut where it is too long: in the grid only. */
		caption?: Snippet<[T]>;
		/** Attributes and attachments of the app's own for an item's tile. */
		tile?: (item: T) => HTMLAttributes<HTMLDivElement>;
		/** Square pictures side by side with their names under them, or a line for each item. */
		layout?: 'grid' | 'list';
		/** The least width of a tile of the grid, in pixels. */
		minTileSize?: number;
		/** The chosen item's key (bindable), or, with `multiple`, the one the keys are on; `null` for none. */
		selected?: string | null;
		/** Called with the key of the item the user chooses, or `null` as they choose nothing. */
		onSelectedChange?: (selected: string | null) => void;
		/** Whether several items can be chosen. */
		multiple?: boolean;
		/**
		 * With `multiple`, the keys of the items chosen (bindable). Those the grid holds no more are left
		 * out as the user next changes the choice.
		 */
		selection?: readonly string[];
		/** Called, with `multiple`, with the keys of the items chosen once the user changes them. */
		onSelectionChange?: (selection: readonly string[]) => void;
		/** Called with the item to open: a double click on it, or Enter while it is chosen. */
		onOpen?: (item: T) => void;
	} = $props();

	const id = $props.id();
	/** The room over a row's tiles, for the chosen one's ring, in pixels. */
	const rowPadding = 4;

	let list = $state<VirtualList<{ key: string; items: T[] }>>();
	/** The width the tiles share, and the heights of the view, a name, a caption and a list's line, in pixels. */
	let width = $state(0);
	let height = $state(0);
	let nameHeight = $state(0);
	let captionHeight = $state(0);
	let lineHeight = $state(0);

	const isList = $derived(layout === 'list');
	const { columns, tileSize } = $derived(
		isList ? { columns: 1, tileSize: 0 } : gridLayout(width, minTileSize)
	);
	const rowHeight = $derived(
		isList
			? lineHeight
			: rowPadding + tileSize + nameHeight + (caption ? captionHeight : 0) + tileGap
	);
	const rows = $derived(
		Array.from({ length: Math.ceil(items.length / columns) }, (_, row) => {
			const start = row * columns;
			return { key: String(row), items: items.slice(start, start + columns) };
		})
	);
	const selectedIndex = $derived(
		selected === null ? -1 : items.findIndex((item) => keyOf(item) === selected)
	);
	const selectedRow = $derived(selectedIndex < 0 ? undefined : Math.floor(selectedIndex / columns));

	const chosenKeys = $derived(new Set(multiple ? selection : selected === null ? [] : [selected]));
	/**
	 * Where a range starts: at the last tile chosen here without one (`key`), as long as the choice is
	 * still the one made here (`selected` and `selection`), and not one the app made since.
	 */
	let anchor: { key: string; selected: string | null; selection: readonly string[] } | null = null;
	/** The key of a chosen tile pressed among others: the others stay chosen until the click, for a drag. */
	let pressedKey: string | null = null;

	const tileId = (item: T) => `${id}-tile-${encodeURIComponent(keyOf(item))}`;

	/** The attributes of the tile of `item`, but the app's own, which are read apart: they don't follow the choice. */
	function attributesOf(item: T, index: number) {
		return {
			id: tileId(item),
			role: 'option',
			'aria-selected': chosenKeys.has(keyOf(item)),
			'data-active': (multiple && usesKeyboard && keyOf(item) === selected) || undefined,
			'aria-setsize': items.length,
			'aria-posinset': index + 1,
			'data-index': index,
			'data-slot': 'thumbnail-tile'
		} as const;
	}

	const isMeasured = $derived(width > 0 && nameHeight > 0 && lineHeight > 0);
	/** The item to reveal once the grid has a size. Not shown, so not reactive. */
	let keyToReveal: string | null = null;

	/**
	 * Scrolls the least needed to show the item `key`, as soon as the grid is laid out; nothing when the
	 * grid doesn't hold it.
	 */
	export function reveal(key: string): void {
		if (!isMeasured) {
			keyToReveal = key;
			return;
		}
		const index = items.findIndex((item) => keyOf(item) === key);
		if (index >= 0) list?.scrollToIndex(Math.floor(index / columns));
	}

	/** Reveals the item asked for before the grid had a size, once its rows are laid out at that size. */
	async function revealAsked() {
		if (!isMeasured || keyToReveal === null) return;
		const key = keyToReveal;
		keyToReveal = null;
		await tick();
		reveal(key);
	}

	function measureView(element: HTMLElement) {
		const observer = new (windowOf(element).ResizeObserver)(() => {
			width = element.clientWidth;
			height = element.clientHeight;
			void revealAsked();
		});
		observer.observe(element);
		return () => observer.disconnect();
	}

	/** Gives `set` the height of the element, now and as the size of the text changes. */
	function measureHeight(set: (height: number) => void) {
		return (element: HTMLElement) => {
			const measure = () => {
				set(element.offsetHeight);
				void revealAsked();
			};
			measure();
			const observer = new (windowOf(element).ResizeObserver)(measure);
			observer.observe(element);
			return () => observer.disconnect();
		};
	}
	const measureNameHeight = measureHeight((value) => (nameHeight = value));
	const measureCaptionHeight = measureHeight((value) => (captionHeight = value));
	const measureLineHeight = measureHeight((value) => (lineHeight = value));

	/** Goes to `item` and chooses it, or none; as `mode` says where several can be chosen. */
	function choose(item: T | undefined, mode: ChoiceMode = 'only') {
		const next = item === undefined ? null : keyOf(item);
		if (multiple) {
			if (item === undefined && mode !== 'only') return;
			const start = rangeStart();
			select(
				item === undefined
					? []
					: selectionAfter(selection, items.map(keyOf), items.indexOf(item), mode, start)
			);
			const key = mode === 'only' || mode === 'toggle' ? next : start;
			anchor = key === null ? null : { key, selected: next, selection };
		}
		if (next === selected) return;
		selected = next;
		onSelectedChange?.(next);
	}

	/** The key of the tile a range starts at: the app's choice once it made one, or the start is gone. */
	function rangeStart(): string | null {
		return anchor?.selected === selected &&
			isChosen(anchor.selection) &&
			items.some((item) => keyOf(item) === anchor?.key)
			? anchor.key
			: selected;
	}

	/** Chooses every item, a range still starting where it did. */
	function chooseAll() {
		const key = rangeStart();
		select(items.map(keyOf));
		anchor = key === null ? null : { key, selected, selection };
	}

	/** Whether `keys` are those of the items chosen. */
	function isChosen(keys: readonly string[]): boolean {
		return keys.length === selection.length && keys.every((key) => chosenKeys.has(key));
	}

	function select(next: readonly string[]) {
		if (isChosen(next)) return;
		selection = next;
		onSelectionChange?.(next);
	}

	/** Chooses the tile pressed, with the main button as the keys held say. */
	function choosePressed(event: PointerEvent) {
		const item = itemAt(event);
		const isAmongChosen =
			multiple && item !== undefined && chosenKeys.has(keyOf(item)) && selection.length > 1;
		// On macOS, Ctrl and the main button open the context menu.
		const isMain = event.button === 0 && !(event.ctrlKey && isApplePlatform());
		const mode = multiple && isMain ? choiceModeOf(event) : 'only';
		pressedKey = isAmongChosen && isMain && mode === 'only' ? keyOf(item) : null;
		choose(item, isAmongChosen && mode === 'only' ? 'move' : mode);
	}

	/** Chooses alone the chosen tile pressed, now that it wasn't dragged. */
	function chooseClicked(event: MouseEvent) {
		const item = itemAt(event);
		if (item !== undefined && keyOf(item) === pressedKey) choose(item);
		pressedKey = null;
	}

	/** The item of the tile a pointer event happened in, if it happened in one. */
	function itemAt(event: MouseEvent): T | undefined {
		const element = (event.target as Element).closest<HTMLElement>('[data-index]');
		return element === null ? undefined : items[Number(element.dataset.index)];
	}

	function handleKeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		const isControl = event.ctrlKey || event.metaKey;
		if (multiple && isControl && !event.altKey && event.key.toLowerCase() === 'a') {
			event.preventDefault();
			usesKeyboard = true;
			chooseAll();
			return;
		}
		// A modified key is the app's, but for those that choose several.
		if ((isControl && !multiple) || event.altKey) return;
		if (event.key === 'Enter') {
			if (selectedIndex >= 0 && !isControl) onOpen?.(items[selectedIndex]);
			return;
		}
		// The page's Space scrolls, while a list's chooses: the tile under the keys is chosen already.
		if (event.key === ' ') {
			event.preventDefault();
			if (multiple && selectedIndex >= 0) {
				usesKeyboard = true;
				choose(items[selectedIndex], 'toggle');
			}
			return;
		}
		const next = tileAfterKey(event.key, selectedIndex, {
			count: items.length,
			columns,
			rowsInView: Math.floor(height / rowHeight)
		});
		if (next === null) return;
		event.preventDefault();
		choose(
			items[next],
			!multiple ? 'only' : event.shiftKey ? 'range' : isControl ? 'move' : 'only'
		);
		reveal(keyOf(items[next]));
		usesKeyboard = true;
		void measureChosenName(event.currentTarget);
	}

	/** The key of the item whose name is cut short, among the names the pointer went over: the last. */
	let cutName = $state<string | null>(null);
	/** The key of the item whose name's tooltip the pointer has opened. */
	let pointerOpen = $state<string | null>(null);
	/** The key of the chosen item while the grid holds the keyboard's focus and its name is cut short. */
	let focusedCutName = $state<string | null>(null);
	/**
	 * Whether the grid holds the focus and the keyboard was used in it last. Not `:focus-visible`: a
	 * browser may still not match it once a key follows a click, and matches it once Shift is held to
	 * click a range.
	 */
	let usesKeyboard = $state(false);

	/** Has Escape close the tooltip, whoever opened it, before the page or the app hears of the key. */
	function closeTooltipOnEscape(element: HTMLElement) {
		const page = element.ownerDocument;
		const close = (event: KeyboardEvent) => {
			if (event.key !== 'Escape' || (pointerOpen === null && focusOpen === null)) return;
			pointerOpen = null;
			focusedCutName = null;
			event.stopPropagation();
		};
		page.addEventListener('keydown', close, { capture: true });
		return () => page.removeEventListener('keydown', close, { capture: true });
	}

	/** The key of the item whose name's tooltip the keyboard's focus opens. */
	const focusOpen = $derived(
		selectedIndex >= 0 && focusedCutName === selected ? focusedCutName : null
	);

	/** Reads whether the name the pointer comes over is cut, before its tooltip hears of the pointer. */
	function measureName(event: PointerEvent) {
		const name = (event.target as Element).closest('[data-slot=thumbnail-name]');
		const item = itemAt(event);
		const key = name !== null && item !== undefined ? keyOf(item) : null;
		// The tile of the open tooltip may have gone, without a word of the pointer.
		if (key !== pointerOpen) pointerOpen = null;
		if (name !== null) cutName = isTextCut(name) ? key : null;
	}

	/** Has the names' tooltips follow the layout, in which another name may be cut. */
	function followLayout(grid: HTMLElement) {
		void layout;
		void tick().then(() => {
			pointerOpen = null;
			if (usesKeyboard) void measureChosenName(grid);
		});
	}

	/** Reads whether the chosen tile's name is cut, once the tile is drawn in `grid`. */
	async function measureChosenName(grid: HTMLElement) {
		await tick();
		if (!grid.matches(':focus')) return;
		const chosen = items[selectedIndex];
		const name =
			chosen === undefined
				? undefined
				: grid.ownerDocument
						.getElementById(tileId(chosen))
						?.querySelector('[data-slot=thumbnail-name]');
		focusedCutName = name && isTextCut(name) ? selected : null;
	}
</script>

{#snippet name(item: T, nameClass: string)}
	{@const key = keyOf(item)}
	{@const isFocusedCut = key === focusOpen}
	<Tooltip
		content={nameOf(item)}
		disabled={key !== cutName && !isFocusedCut}
		open={isFocusedCut || key === pointerOpen}
		onOpenChange={(details: { open: boolean }) => {
			if (details.open) pointerOpen = key;
			else if (pointerOpen === key) pointerOpen = null;
		}}
		closeOnScroll={!isFocusedCut}
		closeOnEscape={false}
	>
		{#snippet trigger(props)}
			<span {...props} data-slot="thumbnail-name" class={nameClass}>{nameOf(item)}</span>
		{/snippet}
	</Tooltip>
{/snippet}

<div class={cn('relative min-h-0', className)} data-slot="thumbnail-grid" data-layout={layout}>
	<div class="invisible absolute h-6" aria-hidden="true" {@attach measureNameHeight}></div>
	{#if caption}
		<div class="invisible absolute h-4" aria-hidden="true" {@attach measureCaptionHeight}></div>
	{/if}
	<div
		class="invisible absolute h-8 touch:h-touch-target"
		aria-hidden="true"
		{@attach measureLineHeight}
	></div>
	<VirtualList
		bind:this={list}
		class={cn(
			'size-full [scrollbar-gutter:stable] overflow-x-hidden rounded-md',
			!usesKeyboard && 'focus-visible:ring-0'
		)}
		items={rows}
		itemHeight={rowHeight}
		key={(row) => row.key}
		overscan={2}
		keepIndex={selectedRow}
		role="listbox"
		tabindex={0}
		aria-label={label}
		aria-multiselectable={multiple || undefined}
		aria-activedescendant={selectedIndex < 0 ? undefined : tileId(items[selectedIndex])}
		onkeydown={handleKeydown}
		onfocus={(event) => {
			usesKeyboard = event.currentTarget.matches(':focus-visible');
			if (usesKeyboard) void measureChosenName(event.currentTarget);
		}}
		onblur={() => {
			usesKeyboard = false;
			focusedCutName = null;
		}}
		onpointerdown={(event) => {
			usesKeyboard = false;
			focusedCutName = null;
			// Not on the scrollbar, which is outside of what the view holds.
			if (event.offsetX < event.currentTarget.clientWidth || event.target !== event.currentTarget)
				choosePressed(event);
		}}
		onclick={chooseClicked}
		ondblclick={(event) => {
			const item = itemAt(event);
			if (item !== undefined) onOpen?.(item);
		}}
		onpointerover={measureName}
		onpointerleave={() => (pointerOpen = null)}
		{@attach measureView}
		{@attach closeTooltipOnEscape}
		{@attach followLayout}
	>
		{#snippet row(entry, rowIndex)}
			{#if isList}
				{#each entry.items as item (keyOf(item))}
					<div
						{...tile?.(item)}
						{...attributesOf(item, rowIndex)}
						class="flex h-full min-w-0 items-center gap-2 rounded-md px-1.5 text-sm text-fg-2 outline-0 -outline-offset-1 outline-primary-strong outline-dashed hover:bg-hover aria-selected:bg-primary-subtle aria-selected:text-fg data-active:outline-1"
					>
						<div
							class="relative grid size-6 shrink-0 place-items-center overflow-hidden rounded-sm bg-sunken text-muted"
						>
							{@render thumbnail(item)}
						</div>
						{@render name(item, 'min-w-0 truncate')}
						{#if marks}
							<div class="flex shrink-0 gap-0.5 empty:hidden">{@render marks(item)}</div>
						{/if}
						{#if details}
							<div class="ml-auto max-w-1/2 shrink-0 truncate text-xs text-muted">
								{@render details(item)}
							</div>
						{/if}
					</div>
				{/each}
			{:else}
				<div
					role="presentation"
					class="grid"
					style:grid-template-columns="repeat({columns}, minmax(0, 1fr))"
					style:column-gap="{tileGap}px"
					style:padding="{rowPadding}px {sidePadding}px 0"
				>
					{#each entry.items as item, column (keyOf(item))}
						<div
							{...tile?.(item)}
							{...attributesOf(item, rowIndex * columns + column)}
							class="group/tile min-w-0"
						>
							<div
								class="relative grid aspect-square place-items-center overflow-hidden rounded-md bg-sunken text-muted ring-primary-strong outline-0 outline-offset-2 outline-primary-strong transition-colors outline-dashed group-hover/tile:bg-active group-aria-selected/tile:ring-2 group-data-active/tile:outline-1"
							>
								{@render thumbnail(item)}
								{#if marks}
									<div class="absolute top-1 right-1 flex gap-0.5 empty:hidden">
										{@render marks(item)}
									</div>
								{/if}
							</div>
							{@render name(
								item,
								'block h-6 truncate px-0.5 pt-1 text-xs text-fg-2 group-aria-selected/tile:text-fg'
							)}
							{#if caption}
								<div class="h-4 truncate px-0.5 text-2xs text-muted">{@render caption(item)}</div>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		{/snippet}
	</VirtualList>
</div>

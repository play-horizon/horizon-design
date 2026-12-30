<!--
@component
The assets of a game editor as a grid of square pictures with their names under them: as many tiles
side by side as fit at `minTileSize`, sharing the width, and only the rows in view rendered, so any
number of items costs one screenful. The app draws each picture (`thumbnail`): an image, a kind's icon,
or the progress of what is still on its way; and `marks` over its top right corner.

The grid is a listbox, one tile chosen at a time (`selected` binds): a press of any button chooses a
tile, so a context menu around the grid acts on the one pressed, and so do the arrows, Page Up and Page
Down, Home and End. A double click or Enter opens the item (`onOpen`). A press beside the tiles
chooses nothing. The chosen tile stays rendered out of view. A name cut short shows whole in a tooltip,
under the pointer and, for the chosen tile, while the grid holds the keyboard's focus.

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
	import { isTextCut } from '../cut-text';
	import { gridLayout, sidePadding, tileAfterKey, tileGap } from './grid-layout';

	let {
		class: className = '',
		items,
		keyOf,
		nameOf,
		label,
		thumbnail,
		marks,
		tile,
		minTileSize = 84,
		selected = $bindable(null),
		onSelectedChange,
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
		/** Draws an item's picture, centred in its square, which clips it. */
		thumbnail: Snippet<[T]>;
		/** Small marks at the top right of an item's picture (an avatar, a lock), not controls. */
		marks?: Snippet<[T]>;
		/** Attributes and attachments of the app's own for an item's tile. */
		tile?: (item: T) => HTMLAttributes<HTMLDivElement>;
		/** The least width of a tile, in pixels. */
		minTileSize?: number;
		/** The chosen item's key (bindable); `null` for none. */
		selected?: string | null;
		/** Called with the key of the item the user chooses, or `null` as they choose nothing. */
		onSelectedChange?: (selected: string | null) => void;
		/** Called with the item to open: a double click on it, or Enter while it is chosen. */
		onOpen?: (item: T) => void;
	} = $props();

	const id = $props.id();
	/** The room over a row's tiles, for the chosen one's ring, in pixels. */
	const rowPadding = 4;

	let list = $state<VirtualList<{ key: string; items: T[] }>>();
	/** The width the tiles share, the height of the view, and a name's height, in pixels. */
	let width = $state(0);
	let height = $state(0);
	let nameHeight = $state(0);

	const layout = $derived(gridLayout(width, minTileSize));
	const rowHeight = $derived(rowPadding + layout.tileSize + nameHeight + tileGap);
	const rows = $derived(
		Array.from({ length: Math.ceil(items.length / layout.columns) }, (_, row) => {
			const start = row * layout.columns;
			return { key: String(row), items: items.slice(start, start + layout.columns) };
		})
	);
	const selectedIndex = $derived(
		selected === null ? -1 : items.findIndex((item) => keyOf(item) === selected)
	);
	const selectedRow = $derived(
		selectedIndex < 0 ? undefined : Math.floor(selectedIndex / layout.columns)
	);

	const tileId = (item: T) => `${id}-tile-${encodeURIComponent(keyOf(item))}`;

	const isMeasured = $derived(width > 0 && nameHeight > 0);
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
		if (index >= 0) list?.scrollToIndex(Math.floor(index / layout.columns));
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

	function measureNameHeight(element: HTMLElement) {
		const observer = new (windowOf(element).ResizeObserver)(() => {
			nameHeight = element.offsetHeight;
			void revealAsked();
		});
		observer.observe(element);
		return () => observer.disconnect();
	}

	function choose(item: T | undefined) {
		const next = item === undefined ? null : keyOf(item);
		if (next === selected) return;
		selected = next;
		onSelectedChange?.(next);
	}

	/** The item of the tile a pointer event happened in, if it happened in one. */
	function itemAt(event: MouseEvent): T | undefined {
		const element = (event.target as Element).closest<HTMLElement>('[data-index]');
		return element === null ? undefined : items[Number(element.dataset.index)];
	}

	function handleKeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		// A modified key is the app's: a shortcut, or the end of a selected range.
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.key === 'Enter') {
			if (selectedIndex >= 0) onOpen?.(items[selectedIndex]);
			return;
		}
		// The page's Space scrolls, while a list's chooses: the tile under the keys is chosen already.
		if (event.key === ' ') event.preventDefault();
		const next = tileAfterKey(event.key, selectedIndex, {
			count: items.length,
			columns: layout.columns,
			rowsInView: Math.floor(height / rowHeight)
		});
		if (next === null) return;
		event.preventDefault();
		choose(items[next]);
		reveal(keyOf(items[next]));
		void measureChosenName(event.currentTarget);
	}

	/** The key of the item whose name is cut short, among the names the pointer went over: the last. */
	let cutName = $state<string | null>(null);
	/** The key of the item whose name's tooltip the pointer has opened. */
	let pointerOpen = $state<string | null>(null);
	/** The key of the chosen item while the grid holds the keyboard's focus and its name is cut short. */
	let focusedCutName = $state<string | null>(null);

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

	/** Reads whether the chosen tile's name is cut, once the tile is drawn in `grid`. */
	async function measureChosenName(grid: HTMLElement) {
		await tick();
		if (!grid.matches(':focus')) return;
		const name = grid.querySelector('[aria-selected=true] [data-slot=thumbnail-name]');
		focusedCutName = name !== null && isTextCut(name) ? selected : null;
	}
</script>

<div class={cn('relative min-h-0', className)} data-slot="thumbnail-grid">
	<div class="invisible absolute h-6 text-xs" aria-hidden="true" {@attach measureNameHeight}></div>
	<VirtualList
		bind:this={list}
		class="size-full [scrollbar-gutter:stable] overflow-x-hidden rounded-md"
		items={rows}
		itemHeight={rowHeight}
		key={(row) => row.key}
		overscan={2}
		keepIndex={selectedRow}
		role="listbox"
		tabindex={0}
		aria-label={label}
		aria-activedescendant={selectedIndex < 0 ? undefined : tileId(items[selectedIndex])}
		onkeydown={handleKeydown}
		onfocus={(event) => {
			if (event.currentTarget.matches(':focus-visible'))
				void measureChosenName(event.currentTarget);
		}}
		onblur={() => (focusedCutName = null)}
		onpointerdown={(event) => {
			focusedCutName = null;
			// Not on the scrollbar, which is outside of what the view holds.
			if (event.offsetX < event.currentTarget.clientWidth || event.target !== event.currentTarget)
				choose(itemAt(event));
		}}
		ondblclick={(event) => {
			const item = itemAt(event);
			if (item !== undefined) onOpen?.(item);
		}}
		onpointerover={measureName}
		onpointerleave={() => (pointerOpen = null)}
		{@attach measureView}
		{@attach closeTooltipOnEscape}
	>
		{#snippet row(entry, rowIndex)}
			<div
				role="presentation"
				class="grid"
				style:grid-template-columns="repeat({layout.columns}, minmax(0, 1fr))"
				style:column-gap="{tileGap}px"
				style:padding="{rowPadding}px {sidePadding}px 0"
			>
				{#each entry.items as item, column (keyOf(item))}
					{@const key = keyOf(item)}
					{@const isFocusedCut = key === focusOpen}
					{@const index = rowIndex * layout.columns + column}
					<div
						{...tile?.(item)}
						id={tileId(item)}
						role="option"
						aria-selected={key === selected}
						aria-setsize={items.length}
						aria-posinset={index + 1}
						data-index={index}
						data-slot="thumbnail-tile"
						class="group/tile min-w-0"
					>
						<div
							class="relative grid aspect-square place-items-center overflow-hidden rounded-md bg-sunken text-muted ring-primary-strong transition-colors group-hover/tile:bg-active group-aria-selected/tile:ring-2"
						>
							{@render thumbnail(item)}
							{#if marks}
								<div class="absolute top-1 right-1 flex gap-0.5 empty:hidden">
									{@render marks(item)}
								</div>
							{/if}
						</div>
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
								<span
									{...props}
									data-slot="thumbnail-name"
									class="block h-6 truncate px-0.5 pt-1 text-xs text-fg-2 group-aria-selected/tile:text-fg"
								>
									{nameOf(item)}
								</span>
							{/snippet}
						</Tooltip>
					</div>
				{/each}
			</div>
		{/snippet}
	</VirtualList>
</div>

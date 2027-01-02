<!--
@component
A game editor's inspector: a column of flat collapsible sections divided by hairlines, a component
each (`cards` in the API). A section opens and closes by its header row, and the sections can be
reordered by drag or keyboard. A header is a plain bold heading: its arrow, at its end, shows while
the pointer or the keyboard is on it, on a closed section, and on a screen without hover. The body of a card marked
`dimmed`, such as that of a component turned off, has its texts and the accent of its controls grey,
while an axis and an error keep their colour.

A card of which there is nothing to show under its header (`hasBody: false`) has no arrow and neither
opens nor closes: its header keeps its title, its menu and its controls, its place among the
keyboard's, and its moves.

Every header is the same height, with or without a subtitle. The subtitle takes at most half the
header and the title what remains, each cut with an ellipsis when longer, so what ends the header
stays in the row and the panel never grows wider than its column. While either is cut, a tooltip on
the header shows both whole, under the pointer and on keyboard focus. The header's keyboard focus ring
is drawn inside it, so a panel placed edge to edge in a scrolling column shows all of it.

The header of a card with a body is a button that opens and closes it. On a header, the up and down
arrows move the focus to the card above or below, Home and End to the first and the last.

With `reorder`, the cards can be reordered: Shift+up and Shift+down on a header move the card
itself, as do two items of its menu, and with the pointer, a card is dragged by its handle, whose
tooltip says so, and dropped on the upper or lower half of another card to go before or after it. What
scrolls the panel does so while the pointer is near its top or bottom edge. Assistive technologies
don't see the handle, and screen readers keep a button's arrow keys for reading: the menu is their way
to reorder, so `reorder` requires `menuLabel`. Where a card went is
said to them (`reorder.movedLabel`).

`headerEnd` draws the controls each card keeps at hand at the end of its header, such as a checkbox
that turns the component off. With `menuLabel`, a header has the menu of the card's other actions
before them: the app's own items (`menu`), those that move the card, then, with `onRemove`, the one
that removes it, named `removeLabel(card)`, except on cards marked `removable: false`. A card whose
menu would hold nothing has none. The menu's button and the handle show while the pointer is on the
header or the keyboard's focus in it, and always on a screen without hover.

The panel only reports a removal: the app removes the card from `cards`. When it does so during
`onRemove`, the focus, which fell with the card, moves to the header that took its place, or to the
one above, or to the empty panel itself, which draws the same ring, once no card is left; an app that
asks first (a confirmation dialog) gives the focus back itself once it removes the card.
-->
<script module lang="ts">
	/** A card of the inspector: one component of the selected object. */
	export type InspectorCard = {
		/** Unique among the cards. */
		id: string;
		/** The card's heading, such as the component's name. */
		title: string;
		/**
		 * A short summary shown after the title, such as the component's main value; cut with an
		 * ellipsis beyond half the header.
		 */
		subtitle?: string;
		/** Greys the card's body, whose values count for nothing now, and which stays usable. */
		dimmed?: boolean;
		/** `false` for a card with nothing under its header, which then neither opens nor closes. */
		hasBody?: boolean;
		/** `false` leaves the removal out of the card's menu, for a component the object can't lose. */
		removable?: boolean;
		/** The app's own data for the card's body (`content`), such as the component's fields. */
		[key: string]: unknown;
	};

	/** The cards' menus: the button is named, and the removal's item too, or there is neither. */
	type MenuProps = {
		/** A card's own actions (`MenuItem`), before the one that removes it. */
		menu?: Snippet<[InspectorCard]>;
	} & (
		| {
				/** The menu button's name and tooltip, translated, such as "Actions of Transform". */
				menuLabel: (card: InspectorCard) => string;
				/** Called with the card whose menu's removal was chosen. */
				onRemove: (card: InspectorCard) => void;
				/** The text of the item that removes a card, translated, such as "Remove Transform". */
				removeLabel: (card: InspectorCard) => string;
		  }
		| {
				menuLabel?: (card: InspectorCard) => string;
				onRemove?: undefined;
				removeLabel?: undefined;
		  }
	);

	/** The texts of each way to reorder the cards. */
	type Reorder = {
		/** The drag handle's tooltip, translated, such as "Drag to reorder". */
		handleLabel: string;
		/** The text of the menu's item that moves a card before the one above, such as "Move up". */
		moveUpLabel: string;
		/** The text of the menu's item that moves a card after the one below, such as "Move down". */
		moveDownLabel: string;
		/**
		 * What screen readers are told once a card moved, translated, such as "Transform moved, 2 of
		 * 4", from the card and its new place, from 1.
		 */
		movedLabel: (card: InspectorCard, position: number, count: number) => string;
	};

	/** Reordering: its menu's button is named, since a screen reader reorders from there. */
	type ReorderProps =
		| {
				/** Lets the user reorder the cards; without it, their order is fixed. */
				reorder: Reorder | undefined;
				menuLabel: (card: InspectorCard) => string;
		  }
		| { reorder?: undefined };
</script>

<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { SvelteSet } from 'svelte/reactivity';
	import type { HTMLAttributes } from 'svelte/elements';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import {
		draggable,
		dropTargetForElements,
		monitorForElements
	} from 'horizon-drag-and-drop/element';
	import { combine } from 'horizon-drag-and-drop';
	import { autoScrollForElements } from 'horizon-drag-and-drop/auto-scroll/element';
	import {
		attachClosestEdge,
		extractClosestEdge,
		reorderWithEdge,
		type Edge
	} from 'horizon-drag-and-drop/closest-edge';
	import { announce } from 'horizon-drag-and-drop/live-region';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { windowOf } from '#lib/own-window.js';
	import { cn } from '#lib/utils.js';
	import MingcuteRightLine from '~icons/mingcute/right-line';
	import MingcuteDotsVerticalLine from '~icons/mingcute/dots-vertical-line';
	import MingcuteMore1Line from '~icons/mingcute/more-1-line';
	import { iconButtonVariants } from '../../components/button/button-variants';
	import { Menu, MenuItem, MenuSeparator } from '../../components/menu/index.js';
	import Tooltip from '../../components/tooltip/Tooltip.svelte';
	import { isTextCut } from '../cut-text';
	import { setTextDragPreview } from '../drag-preview';

	let {
		class: className = '',
		cards = $bindable<InspectorCard[]>([]),
		expandedIds = $bindable<string[]>([]),
		content,
		onCardsChange,
		onExpandedChange,
		headerEnd,
		menuLabel,
		menu,
		onRemove,
		removeLabel,
		reorder
	}: {
		/** Classes added to the column's element. */
		class?: string;
		/** The cards, top to bottom. */
		cards?: InspectorCard[];
		/** The ids of the open cards. */
		expandedIds?: string[];
		/** A card's body, shown while it is open. */
		content?: Snippet<[InspectorCard]>;
		/** Called with the cards in their new order after the user moves one. */
		onCardsChange?: (cards: InspectorCard[]) => void;
		/** Called with the ids of the open cards after the user opens or closes one. */
		onExpandedChange?: (expandedIds: string[]) => void;
		/** Small controls at the end of a card's header, after its menu, each with its own name. */
		headerEnd?: Snippet<[InspectorCard]>;
	} & MenuProps &
		ReorderProps = $props();

	/**
	 * What shows with the pointer or the keyboard's focus on its header, where there is a pointer that
	 * hovers.
	 */
	const onHeaderHover =
		'transition-opacity [@media(hover:hover)]:opacity-0 group-hover/header:opacity-100 group-has-focus-visible/header:opacity-100 data-[state=open]:opacity-100';

	const componentId = $props.id();
	/** Tags this panel's drags: its cards take nothing else, and other views ignore them. */
	const dragType = `${componentId}-card`;

	let panel = $state<HTMLElement>();
	let draggingId = $state<string | null>(null);
	/** Where the dragged card would land: above or below the card under the pointer. */
	let dropTarget = $state.raw<{ id: string; edge: Edge } | null>(null);

	/** The cards whose title or subtitle is cut: their headers have a tooltip. */
	const cutCards = new SvelteSet<string>();

	/** Keeps whether a header cuts a text of `card`, as they and the header's width change. */
	function trackCut(card: InspectorCard): Attachment<HTMLElement> {
		return (header) => {
			const { id, title, subtitle } = card;
			// Read, so a new text is measured: it may leave the width of its element as it was.
			void [title, subtitle];
			const texts = [...header.querySelectorAll('span')];
			const measure = () => {
				if (texts.some(isTextCut)) cutCards.add(id);
				else cutCards.delete(id);
			};
			const observer = new (windowOf(header).ResizeObserver)(measure);
			for (const text of texts) observer.observe(text);
			// A font that loads changes the text's width, not its element's. jsdom has no `fonts`.
			const { fonts } = header.ownerDocument;
			fonts?.addEventListener('loadingdone', measure);
			// What was measured stays until the next measure: an open tooltip outlives a new `cards`.
			return () => {
				observer.disconnect();
				fonts?.removeEventListener('loadingdone', measure);
			};
		};
	}

	function headerId(id: string): string {
		return `${componentId}-header-${encodeURIComponent(id)}`;
	}

	function bodyId(id: string): string {
		return `${componentId}-body-${encodeURIComponent(id)}`;
	}

	function focusHeader(id: string | undefined) {
		if (id !== undefined) panel?.ownerDocument.getElementById(headerId(id))?.focus();
	}

	/** Opens or closes a card; the reported ids leave out those of cards no longer shown. */
	function toggleExpanded(id: string) {
		const shown = expandedIds.filter((v) => cards.some((c) => c.id === v));
		const next = shown.includes(id) ? shown.filter((v) => v !== id) : [...shown, id];
		expandedIds = next;
		onExpandedChange?.(next);
	}

	/** Whether the keyboard focus is nowhere (on the body), as when the focused button is removed. */
	function isFocusLost(): boolean {
		if (!panel) return false;
		const { activeElement, body } = panel.ownerDocument;
		return activeElement === null || activeElement === body;
	}

	/**
	 * Reports the removal; if the app removed the card meanwhile (replacing `cards` or changing it in
	 * place), the focus, which fell with the card's menu, moves to the header that took its
	 * place, or to the one above, or to the panel once it is empty.
	 */
	async function removeCard(card: InspectorCard, index: number) {
		onRemove?.(card);
		await tick();
		const ids = cards.map((c) => c.id);
		if (ids.includes(card.id) || !isFocusLost()) return;
		if (ids.length === 0) panel?.focus();
		else focusHeader(ids[index] ?? ids[index - 1]);
	}

	/**
	 * Shows the cards in the order `next`, reports it, and tells screen readers where the card that was
	 * at `from` is now, unless the app put it back.
	 */
	function showMoved(next: InspectorCard[], from: number) {
		const card = cards[from];
		cards = next;
		onCardsChange?.(next);
		const index = cards.findIndex((c) => c.id === card.id);
		if (reorder && index !== -1 && index !== from)
			announce(reorder.movedLabel(card, index + 1, cards.length));
	}

	/** Moves the card at `index` before the one above it (-1), or after the one below (1). */
	function moveCard(index: number, delta: -1 | 1) {
		const to = index + delta;
		if (to < 0 || to >= cards.length) return;
		showMoved(cards.toSpliced(index, 1).toSpliced(to, 0, cards[index]), index);
	}

	/** Moves the card at `index` as Shift+arrows on its header ask, and keeps the focus on that header. */
	async function moveWithKey(index: number, delta: -1 | 1) {
		const { id } = cards[index];
		moveCard(index, delta);
		// Reordering moves the header's element, which loses the focus in some browsers.
		await tick();
		focusHeader(id);
	}

	function handleHeaderKeydown(event: KeyboardEvent, index: number) {
		const last = cards.length - 1;
		if (event.shiftKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
			if (!reorder) return;
			event.preventDefault();
			void moveWithKey(index, event.key === 'ArrowUp' ? -1 : 1);
			return;
		}
		const targets: Record<string, number> = {
			ArrowUp: index > 0 ? index - 1 : last,
			ArrowDown: index < last ? index + 1 : 0,
			Home: 0,
			End: last
		};
		const target = targets[event.key];
		if (target === undefined) return;
		event.preventDefault();
		focusHeader(cards[target]?.id);
	}

	function isOwnDrag(data: Record<string | symbol, unknown>): boolean {
		return data.type === dragType;
	}

	/** A card's handle drags the card, shown by its title beside the pointer. */
	function handleDrag(card: InspectorCard): Attachment<HTMLElement> {
		return (element) =>
			draggable({
				element,
				getInitialData: () => ({ type: dragType, id: card.id }),
				onGenerateDragPreview: ({ nativeSetDragImage }) =>
					setTextDragPreview(nativeSetDragImage, card.title),
				onDragStart: () => (draggingId = card.id)
			});
	}

	/** A card takes the dragged card above or below it, whichever half the pointer is over. */
	function cardDrop(card: InspectorCard): Attachment<HTMLElement> {
		return (element) =>
			dropTargetForElements({
				element,
				canDrop: ({ source }) => isOwnDrag(source.data),
				// The gaps between cards keep the last card hovered, so a drop there still lands.
				getIsSticky: () => true,
				getData: ({ input, element }) =>
					attachClosestEdge({ id: card.id }, { input, element, allowedEdges: ['top', 'bottom'] }),
				onDrag: ({ self, source }) => {
					const edge = extractClosestEdge(self.data);
					const next = edge && source.data.id !== card.id ? { id: card.id, edge } : null;
					if (next?.id !== dropTarget?.id || next?.edge !== dropTarget?.edge) dropTarget = next;
				},
				onDragLeave: () => {
					if (dropTarget?.id === card.id) dropTarget = null;
				}
			});
	}

	/** The nearest element around `element`, or itself, that has something to scroll up or down. */
	function scrollerOf(element: HTMLElement): HTMLElement | null {
		for (let around: HTMLElement | null = element; around; around = around.parentElement) {
			// One that only hides or scrolls what is too wide computes to `auto` here too.
			const canScroll = /auto|scroll/.test(getComputedStyle(around).overflowY);
			if (canScroll && around.scrollHeight > around.clientHeight) return around;
		}
		return null;
	}

	/**
	 * Makes the panel a drop target of its own cards, so a card stays hovered only across the gaps
	 * between cards (stickiness ends where the panel does), and ends every drag of the panel,
	 * moving a card dropped on another next to it. Meanwhile, what scrolls the panel does so near its
	 * edges: the app's own element most often, looked for as a drag starts, once it is laid out.
	 */
	function panelDrop(element: HTMLElement) {
		let stopScrolling: (() => void) | undefined;
		return combine(
			() => stopScrolling?.(),
			dropTargetForElements({ element, canDrop: ({ source }) => isOwnDrag(source.data) }),
			monitorForElements({
				canMonitor: ({ source }) => isOwnDrag(source.data),
				onDragStart: () => {
					const scroller = scrollerOf(element);
					if (scroller)
						stopScrolling = autoScrollForElements({
							element: scroller,
							getAllowedAxis: () => 'vertical'
						});
				},
				onDrop: ({ source, location }) => {
					stopScrolling?.();
					draggingId = null;
					dropTarget = null;
					// The innermost target: a card, or the panel itself, which moves nothing.
					const target = location.current.dropTargets[0]?.data;
					if (typeof target?.id !== 'string') return;
					const startIndex = cards.findIndex((c) => c.id === source.data.id);
					const next = reorderWithEdge({
						list: cards,
						startIndex,
						indexOfTarget: cards.findIndex((c) => c.id === target.id),
						closestEdgeOfTarget: extractClosestEdge(target),
						axis: 'vertical'
					});
					if (next.some((card, i) => card !== cards[i])) showMoved(next, startIndex);
				}
			})
		);
	}
</script>

<!-- Empty, it is as high as a header, so its ring has a box to be drawn in. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex (never a tab stop: the empty panel only takes the focus of its last card) -->
<div
	bind:this={panel}
	{@attach panelDrop}
	data-slot="inspector-panel"
	tabindex={cards.length === 0 ? -1 : undefined}
	class={cn('flex flex-col text-sm', focusRing.row, cards.length === 0 && 'min-h-8', className)}
>
	{#each cards as card, i (card.id)}
		{@const hasBody = card.hasBody !== false}
		{@const isExpanded = hasBody && expandedIds.includes(card.id)}
		{@const moveLabels = cards.length > 1 ? reorder : undefined}
		{@const isRemovable = onRemove !== undefined && card.removable !== false}

		<div
			{@attach cardDrop(card)}
			data-slot="inspector-panel-card"
			class={cn(
				'relative flex flex-col border-b border-border transition-opacity duration-150',
				draggingId === card.id && 'opacity-30'
			)}
		>
			{#if dropTarget?.id === card.id}
				<div
					class={[
						'pointer-events-none absolute inset-x-0 z-1 h-0.5 bg-primary',
						dropTarget.edge === 'top' ? 'top-0' : 'bottom-0'
					]}
					data-slot="inspector-panel-drop-line"
					data-edge={dropTarget.edge}
					aria-hidden="true"
				></div>
			{/if}
			<div class="group/header flex items-center pr-2 transition-colors hover:bg-hover/50">
				<!-- No width of its own (w-0, then flex-1): the header's text never widens the panel, even
				     inside a container sized by its content, such as a scroll area's. -->
				<Tooltip
					triggerId={headerId(card.id)}
					disabled={!cutCards.has(card.id)}
					positioning={{ placement: 'top-start' }}
				>
					{#snippet content()}
						<span class="block font-medium">{card.title}</span>
						{#if card.subtitle}
							<span class="block">{card.subtitle}</span>
						{/if}
					{/snippet}
					{#snippet trigger(tooltipProps: HTMLAttributes<HTMLElement>)}
						<!-- Without a body it is no button, as a press does nothing, but the arrow keys and the
						     card's moves still reach it. -->
						<svelte:element
							this={hasBody ? 'button' : 'div'}
							{...mergeProps(tooltipProps, {
								onclick: hasBody ? () => toggleExpanded(card.id) : undefined,
								onkeydown: (event: KeyboardEvent) => handleHeaderKeydown(event, i)
							})}
							type={hasBody ? 'button' : undefined}
							role={hasBody ? undefined : 'group'}
							aria-labelledby={hasBody ? undefined : headerId(card.id)}
							tabindex={hasBody ? undefined : 0}
							id={headerId(card.id)}
							{@attach trackCut(card)}
							data-slot="inspector-panel-header"
							aria-expanded={hasBody ? isExpanded : undefined}
							aria-controls={hasBody ? bodyId(card.id) : undefined}
							aria-keyshortcuts={reorder ? 'Shift+ArrowUp Shift+ArrowDown' : undefined}
							class={cn(
								'flex h-8 w-0 min-w-0 flex-1 cursor-default items-center gap-1.5 pr-1 pl-3 text-left',
								focusRing.row
							)}
						>
							<span class="min-w-0 flex-1 truncate font-semibold">{card.title}</span>
							{#if card.subtitle}
								<span class="max-w-1/2 min-w-0 truncate text-xs text-muted">{card.subtitle}</span>
							{/if}
							{#if hasBody}
								<MingcuteRightLine
									aria-hidden="true"
									class={cn(
										isExpanded && ['rotate-90', onHeaderHover],
										'size-3.5 shrink-0 text-muted transition-[opacity,rotate] duration-200'
									)}
								/>
							{/if}
						</svelte:element>
					{/snippet}
				</Tooltip>
				{#if menuLabel && (menu || moveLabels || isRemovable)}
					<Menu
						triggerLabel={menuLabel(card)}
						triggerClass={cn(
							iconButtonVariants({ variant: 'ghost', size: 'xs' }),
							'mx-1 size-6 touch:size-control-xs',
							onHeaderHover
						)}
					>
						{#snippet triggerIcon()}
							<MingcuteMore1Line aria-hidden="true" />
						{/snippet}
						{@render menu?.(card)}
						{#if moveLabels}
							{#if menu}
								<MenuSeparator />
							{/if}
							<MenuItem value="move-up" disabled={i === 0} onSelect={() => moveCard(i, -1)}>
								{moveLabels.moveUpLabel}
							</MenuItem>
							<MenuItem
								value="move-down"
								disabled={i === cards.length - 1}
								onSelect={() => moveCard(i, 1)}
							>
								{moveLabels.moveDownLabel}
							</MenuItem>
						{/if}
						{#if isRemovable && removeLabel}
							{#if menu || moveLabels}
								<MenuSeparator />
							{/if}
							<MenuItem value="remove" onSelect={() => void removeCard(card, i)}>
								{removeLabel(card)}
							</MenuItem>
						{/if}
					</Menu>
				{/if}
				{@render headerEnd?.(card)}
				{#if reorder}
					<Tooltip content={reorder.handleLabel}>
						{#snippet trigger(tooltipProps: HTMLAttributes<HTMLElement>)}
							<!-- Pointer only: on the keyboard, Shift+arrows on the header move the card. -->
							<div
								{...tooltipProps}
								{@attach handleDrag(card)}
								aria-hidden="true"
								data-slot="inspector-panel-handle"
								class={cn(
									'ml-1 flex shrink-0 cursor-grab items-center rounded text-muted hover:text-fg active:cursor-grabbing',
									onHeaderHover
								)}
							>
								<!-- The icon's two rows of three dots, turned into the usual upright grip. -->
								<MingcuteDotsVerticalLine class="size-4 rotate-90" />
							</div>
						{/snippet}
					</Tooltip>
				{/if}
			</div>

			{#if hasBody}
				<div
					id={bodyId(card.id)}
					class={cn(
						'grid transition-[grid-template-rows] duration-200 ease-out',
						isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
					)}
					inert={!isExpanded}
				>
					<div class="overflow-hidden">
						<div
							data-slot="inspector-panel-body"
							class={[
								'px-3 pb-3',
								// The texts and the accent in the grey of a label, which stays legible: a faded one
								// wouldn't. What names something by its colour (an axis, an error) keeps it.
								card.dimmed &&
									'text-muted [--fg-2:var(--muted)] [--fg:var(--muted)] [--on-primary:var(--background)] [--primary-border:var(--muted)] [--primary-hover:var(--muted)] [--primary-strong:var(--muted)] [--primary-subtle:transparent] [--primary:var(--muted)]'
							]}
						>
							{#if content}
								{@render content(card)}
							{/if}
						</div>
					</div>
				</div>
			{/if}
		</div>
	{/each}
</div>

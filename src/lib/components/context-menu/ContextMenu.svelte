<!--
@component
A menu opened by a right click (or a long press) on its content (Ark Menu), or from the keyboard
by Shift+F10 or the Menu key while the area around the content, named by `label`, or an element in
it has the focus (the area is in the tab order, with the focus ring of a control): its `groups` of
items, each with its keyboard shortcut if it has one, with a line between groups and each titled group
named by its title; Ark's `onSelect` reports the chosen item's `id`. A menu opened from the keyboard
shows at the area's top left corner. `frosted` for a translucent surface. Its items, titles and lines are `Menu`'s, and it stays
inside the window and zooms in from where it was opened, as a `Menu` does. Once closed, it gives
the focus back to what had it before the right click or the key, or to the area (without a focus
ring after a close with the pointer). A context menu is hard to find: the app offers the same
actions elsewhere too (a menu button, a toolbar).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { on } from 'svelte/events';
	import { Menu, type MenuOpenChangeDetails } from '@ark-ui/svelte';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import OverlayPortal from '#lib/overlay/OverlayPortal.svelte';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { QuietFocusReturn } from '#lib/focus/quiet-focus-return.js';
	import { overlayPositioning, type OverlayPositioning } from '#lib/overlay/positioning.js';
	import Kbd from '../kbd/Kbd.svelte';
	import { menuContentClass } from '../menu/menu-content';
	import MenuGroup from '../menu/MenuGroup.svelte';
	import MenuGroupLabel from '../menu/MenuGroupLabel.svelte';
	import MenuItem from '../menu/MenuItem.svelte';
	import MenuSeparator from '../menu/MenuSeparator.svelte';

	/** An item to choose. */
	interface ContextMenuItem {
		/** A stable id, unique in the menu, which is also the item's value. */
		id: string;
		/** The item's text. */
		label: string;
		/** Shows an item that can't be chosen. */
		disabled?: boolean;
		/**
		 * The shortcut that does the same, formatted ("Ctrl D"): shown at the item's end, and its
		 * description for assistive technology. The app listens for the keys itself.
		 */
		shortcut?: string;
	}

	/** A group of items. */
	interface ContextMenuGroup {
		/** A stable id, unique in the menu. */
		id: string;
		/**
		 * The group's title, which names it for assistive technology; an untitled group is a plain
		 * run of items.
		 */
		label?: string;
		/** The group's items, in order. */
		items: ContextMenuItem[];
	}

	let {
		label,
		groups = [],
		children,
		class: className = '',
		frosted = false,
		onOpenChange,
		positioning,
		...rest
	}: {
		/**
		 * The name of the area around the content, translated, such as "Scene": the keyboard focuses
		 * the area to open the menu from it.
		 */
		label: string;
		/** The menu's groups, in order, with a line between each. */
		groups?: ContextMenuGroup[];
		/** The content that opens the menu on a right click. */
		children?: Snippet;
		/**
		 * Classes merged onto the focusable area around the content, such as its radius (by default
		 * `rounded-lg`, a card's), which its focus ring follows.
		 */
		class?: string;
		/** A translucent, blurred surface: for overlays above busy content only. */
		frosted?: boolean;
		/** Called with the new state when the menu opens or closes. */
		onOpenChange?: (details: MenuOpenChangeDetails) => void;
		/**
		 * Ark's positioning options, over the kit's; the overlay stays clear of the edges the app
		 * reserves (`--overlay-inset-top` and the other three) whatever they are.
		 */
		positioning?: OverlayPositioning;
		/**
		 * Other props of Ark's `Menu.Root`, such as `onSelect`. `lazyMount` is on unless set to
		 * `false`: the items are created as the menu first opens, not with the page.
		 */
		[key: string]: unknown;
	} = $props();

	const environment = useEnvironmentContext();
	const focusReturn = new QuietFocusReturn();
	$effect(() => focusReturn.listen(environment().getDocument()));

	// The right click's press takes the focus from the element that had it (to the area, or to the
	// body), so Ark, which gives the focus back to the element that has it when the menu opens, would
	// give it there. What had it before the press is recorded, and the menu gives the focus back to
	// it instead; opened from the keyboard, the area had it.
	let area: HTMLElement | undefined;
	let focusBeforePress: Element | null = null;
	let returnFocusTo: HTMLElement | null = null;

	$effect(() => {
		const document = environment().getDocument();
		const recordFocus = () => (focusBeforePress = document.activeElement);
		return on(document, 'pointerdown', recordFocus, { capture: true });
	});

	function changeOpen(details: MenuOpenChangeDetails) {
		if (details.open) {
			const document = environment().getDocument();
			const focused = document.activeElement;
			const owner = focused === document.body || focused === area ? focusBeforePress : focused;
			returnFocusTo = owner instanceof HTMLElement && owner !== document.body ? owner : null;
		} else {
			focusReturn.arm();
		}
		onOpenChange?.(details);
	}

	/**
	 * Opens the menu from the keyboard, as the platform's own context menu opens: Shift+F10 or the
	 * Menu key. The menu opens as on a right click at the area's top left corner.
	 */
	function openFromKeyboard(event: KeyboardEvent) {
		if (event.key !== 'ContextMenu' && !(event.key === 'F10' && event.shiftKey)) return;
		if (!(event.currentTarget instanceof HTMLElement)) return;
		event.preventDefault();
		focusBeforePress = event.currentTarget;
		const box = event.currentTarget.getBoundingClientRect();
		event.currentTarget.dispatchEvent(
			new MouseEvent('contextmenu', {
				bubbles: true,
				cancelable: true,
				clientX: box.left,
				clientY: box.top
			})
		);
	}
</script>

{#snippet menuItems(entries: ContextMenuItem[])}
	{#each entries as item (item.id)}
		<MenuItem
			value={item.id}
			disabled={item.disabled}
			aria-description={item.shortcut}
			data-slot="context-menu-item"
		>
			{item.label}
			{#if item.shortcut}
				<Kbd class="ml-auto" aria-hidden="true">{item.shortcut}</Kbd>
			{/if}
		</MenuItem>
	{/each}
{/snippet}

<Menu.Root
	onOpenChange={changeOpen}
	finalFocusEl={() => (returnFocusTo?.isConnected ? returnFocusTo : null)}
	lazyMount
	positioning={overlayPositioning(positioning, () => environment().getDocument())}
	{...rest}
>
	<Menu.ContextTrigger data-slot="context-menu-trigger">
		{#snippet asChild(getProps)}
			<!-- In the tab order, so the keyboard can open the menu from it: a group whose one action is
			     its keyboard shortcut, which no interactive role describes. -->
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div
				{...getProps()}
				bind:this={area}
				role="group"
				tabindex="0"
				aria-label={label}
				aria-keyshortcuts="Shift+F10 ContextMenu"
				class={cn('rounded-lg', focusRing.control, className)}
				onkeydown={openFromKeyboard}
			>
				{@render children?.()}
			</div>
		{/snippet}
	</Menu.ContextTrigger>
	<OverlayPortal>
		<Menu.Positioner>
			<Menu.Content
				class={menuContentClass(frosted)}
				data-keyboard-modality={focusReturn.keyboard || undefined}
				onpointermove={focusReturn.onpointermove}
				data-slot="context-menu-content"
			>
				{#each groups as group, index (group.id)}
					{#if index > 0}
						<MenuSeparator data-slot="context-menu-separator" />
					{/if}
					{#if group.label}
						<MenuGroup data-slot="context-menu-group">
							<MenuGroupLabel data-slot="context-menu-label">{group.label}</MenuGroupLabel>
							{@render menuItems(group.items)}
						</MenuGroup>
					{:else}
						{@render menuItems(group.items)}
					{/if}
				{/each}
			</Menu.Content>
		</Menu.Positioner>
	</OverlayPortal>
</Menu.Root>

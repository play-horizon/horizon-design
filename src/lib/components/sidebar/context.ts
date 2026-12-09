/**
 * The context a `Sidebar` gives its `SidebarItem`s: whether it is collapsed, and the one tooltip
 * all its items share, which shows the text of the item it is on while only the icons are
 * visible. One tooltip for the whole navigation, however many items it has, keeps the sidebar
 * cheap to render.
 * @module
 */
import { createContext } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';

/** What an item tells its `Sidebar`, read when its tooltip needs it. */
export interface SidebarItemEntry {
	/** The item's text, the tooltip's while it is on the item. */
	label: () => string;
	/** The id the app gives the item's element, or `undefined` to let the sidebar give one. */
	id: () => string | undefined;
}

/** What a `Sidebar` tells its items. */
export interface SidebarContext {
	/** Whether the sidebar is narrowed to its icons (reactive). */
	readonly collapsed: boolean;
	/**
	 * Gives the sidebar's tooltip the item whose trigger value is `value`: its text, read from
	 * `label` while the tooltip is on it, and the id the app gives its element, if any, which the
	 * tooltip then finds it by; returns what takes it back, when the item goes.
	 */
	addItem(value: string, item: SidebarItemEntry): () => void;
	/**
	 * The props the element of the item whose trigger value is `value` takes, besides the
	 * tooltip's trigger props (`triggerProps`), for the tooltip: they tell it which item holds the
	 * keyboard's focus.
	 */
	triggerAttributes(value: string): HTMLAttributes<HTMLElement>;
	/**
	 * The trigger props of the sidebar's tooltip for the element of the item whose trigger value
	 * is `value` (reactive): its id, and the listeners that load the tooltip's code until it has
	 * loaded, then Ark's trigger props.
	 */
	triggerProps(value: string): HTMLAttributes<HTMLElement>;
}

const [getContext, setContext, hasContext] = createContext<SidebarContext>();

/** Gives the items under the calling `Sidebar` its state and its tooltip. */
export function setSidebarContext(context: SidebarContext): void {
	setContext(context);
}

/** The state of the `Sidebar` around the calling item, or `undefined` outside any sidebar. */
export function sidebarContext(): SidebarContext | undefined {
	return hasContext() ? getContext() : undefined;
}

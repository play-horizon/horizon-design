/**
 * The scrim: what darkens the page under a modal overlay (`OverlayScrim`, in `Dialog`, `AlertDialog`,
 * `Sheet`, `Drawer`, `CommandPalette` and `Tour`), its look, and whether one darkens the page now
 * (`pageScrim`), which an app reads to darken what the page's own scrim can't cover (`Scrim`).
 * @module
 */
import { untrack } from 'svelte';

/** The scrim's look, and its fade as it opens and closes, by its `data-state`. */
export const scrimClass =
	'fixed inset-0 z-60 bg-scrim data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in';

/** How many open overlays darken the page. */
let shown = $state(0);

/** Whether the page is darkened. */
export const pageScrim = {
	/**
	 * Whether the scrim of an open overlay darkens the page now (reactive): from the moment it opens,
	 * as its fade starts, to the moment it closes, as it fades out. An overlay in another window the
	 * page shows a view in (`ViewWindow`) darkens that window, and doesn't count.
	 */
	get isShown(): boolean {
		return shown > 0;
	}
};

/** Counts the scrim `element` among those that darken the page, for as long as it is attached. */
export function darkensPage(element: Element): (() => void) | undefined {
	if (element.ownerDocument !== document) return undefined;
	untrack(() => (shown += 1));
	return () => (shown -= 1);
}

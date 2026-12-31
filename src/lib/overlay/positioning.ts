/**
 * Where the kit's anchored overlays may go: `overlayPositioning` keeps a list, a menu, a popover,
 * a hover card or a tooltip clear of the edges the app reserves with `--overlay-inset-top`,
 * `--overlay-inset-right`, `--overlay-inset-bottom` and `--overlay-inset-left`
 * (`styles/overlay-insets.css`).
 * @module
 */
import type { PopoverRootProps } from '@ark-ui/svelte/popover';

/** Ark's positioning options of an anchored overlay. */
export type OverlayPositioning = NonNullable<PopoverRootProps['positioning']>;

/** How far from the window's edges Ark keeps an overlay by default, in pixels. */
const defaultOverflowPadding = 8;

/**
 * The room Floating UI leaves between an overlay and each of the window's edges: `gap` pixels
 * inside what the app keeps clear, read in the overlay's own document each time the overlay is placed,
 * so it follows an inset that changes with the window. A class, as Zag copies the values of a plain object once; its sides
 * are properties of the instance, as some versions of Floating UI copy them with a spread, which
 * leaves out a prototype's getters.
 */
class OverflowPadding {
	constructor(gap: number, getDocument: () => Document) {
		for (const edge of ['top', 'right', 'bottom', 'left']) {
			Object.defineProperty(this, edge, {
				enumerable: true,
				get: () => {
					const root = getComputedStyle(getDocument().documentElement);
					return gap + (parseFloat(root.getPropertyValue(`--overlay-inset-${edge}`)) || 0);
				}
			});
		}
	}
}

/**
 * The app's `positioning` with the insets added to its `overflowPadding` (Ark's 8 px by default),
 * so the overlay flips, shifts and takes its available size inside them. `getDocument` gives the
 * document the overlay is in (`useEnvironmentContext`), whose insets they are.
 */
export function overlayPositioning(
	positioning: OverlayPositioning | undefined,
	getDocument: () => Document
): OverlayPositioning {
	const padding = new OverflowPadding(
		positioning?.overflowPadding ?? defaultOverflowPadding,
		getDocument
	);
	// Zag types this option as a number and hands it as it is to Floating UI, whose padding takes
	// each side on its own. Its `boundary` option, which could say the same, would also stop
	// `hideWhenDetached` from seeing the trigger scrolled out of its scroll area.
	return { ...positioning, overflowPadding: padding as unknown as number };
}

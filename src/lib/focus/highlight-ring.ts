/**
 * The ring of the option or item the keyboard highlights in an open list or menu, whose focus stays
 * on the list itself or on its text field: the kit's row ring (`focusRing.row`) drawn inside the
 * option, at the ring tokens' width. It shows while the keys were used last, so none follows the
 * pointer: the list carries the class `group/options` and, from a `LastInput`,
 * `data-keyboard-modality`.
 * @module
 */

/** The ring classes of an option of a `group/options` list, on the one the keyboard highlights. */
export const highlightRing =
	'group-data-keyboard-modality/options:data-highlighted:ring-[length:var(--focus-ring-width)] group-data-keyboard-modality/options:data-highlighted:ring-primary-strong group-data-keyboard-modality/options:data-highlighted:ring-inset';

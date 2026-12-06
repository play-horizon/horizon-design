/**
 * The footer of the kit's panels (`Dialog`, `AlertDialog`, `Sheet`, `Drawer` and `Popover`), drawn
 * one way in all of them: a band on the surface colour under a border, its buttons at the end,
 * wrapping onto another line when they don't fit. Each panel adds the side padding of its body, so
 * the buttons line up with the content above.
 * @module
 */

/** The classes of a panel's footer, but its side padding. */
export const overlayFooterClass =
	'flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border bg-surface py-3';

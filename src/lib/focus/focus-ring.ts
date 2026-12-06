/**
 * The library's three focus rings, one per kind of element, each drawn on keyboard focus only
 * (`:focus-visible`; a text field matches it whenever it is focused, so it keeps its ring):
 * `control` for buttons and other controls, a 2 px ring 2 px outside the box; `field` for text
 * fields and the frames that hold one, the primary border with a soft 3 px halo; `row` for the
 * rows of lists, trees and menus, a 2 px ring inside the row, so a scrolling container never
 * clips it. Components merge the class string onto their focusable element; a link or button
 * stretched over a card by its `::after` takes `stretched`, the control ring drawn on that
 * `::after`, around the card.
 * @module
 */

/** The class strings of the focus rings, by kind of element. */
export const focusRing = {
	/** Buttons and other controls: a 2 px ring, 2 px outside the box. */
	control:
		'outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
	/** Text fields, and the frames that hold one: the primary border and a soft 3 px halo. */
	field:
		'outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20',
	/**
	 * A link or button whose `::after` covers a card, so the whole card is its target: the control
	 * ring, drawn around that `::after`, which the component places and rounds as the card.
	 */
	stretched:
		'outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary focus-visible:after:ring-offset-2 focus-visible:after:ring-offset-background',
	/** Rows of lists, trees and menus: a 2 px ring inside the row. */
	row: 'outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset'
} as const;

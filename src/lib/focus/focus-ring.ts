/**
 * The library's focus rings, one per kind of element, each drawn on keyboard focus only
 * (`:focus-visible`; a text field matches it whenever it is focused, so it keeps its ring), and
 * exported so an app's own focusable elements (a logo's link, a poster card, a row it renders)
 * draw exactly the kit's rings. Each kind's width and offset are the tokens `--focus-ring-width`
 * and `--focus-ring-offset` (2 px each), which an app raises where a thicker ring is needed, such
 * as on a TV: `control` for buttons and other controls, a ring of that width that far outside the
 * box; `field` for text fields and the frames that hold one, the primary border with a soft halo
 * one and a half times as wide; `row` for the rows of lists, trees and menus, a ring inside the
 * row, so a scrolling container never clips it. Elements merge the class string onto their
 * focusable element; a link or button stretched over a card by its `::after` takes `stretched`,
 * the control ring drawn on that `::after`, around the card. Where the app turns the focus lift
 * on (`data-focus-lift`, `styles/focus.css`), a focused control also takes the `scale` of
 * `--focus-lift-scale`. `control` and `stretched` have a band of the page's colour inside the ring;
 * over a picture they take the same band outside it, where the element that holds the picture sets
 * `--focus-ring-band` (transparent by default) to `var(--background)`.
 * The band's colour is set at rest too: a control that animates its colours would otherwise fade it from
 * its text's colour, as a second ring.
 * @module
 */

/**
 * The class strings of the focus rings, by kind of element.
 *
 * @example
 * ```svelte
 * <a href="/" class={cn('rounded-lg', focusRing.control)}><Logo /></a>
 * ```
 */
export const focusRing = {
	/**
	 * Buttons and other controls: a `--focus-ring-width` ring, `--focus-ring-offset` outside the
	 * box (2 px each); scaled by `--focus-lift-scale` where the focus lift is on.
	 */
	control:
		'outline-none focus-visible:outline-[length:var(--focus-ring-width)] focus-visible:outline-offset-[calc(var(--focus-ring-width)+var(--focus-ring-offset))] outline-(color:--focus-ring-band) focus-visible:outline-solid focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-primary-strong focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-background focus-lift:focus-visible:[scale:var(--focus-lift-scale)]',
	/**
	 * Text fields, and the frames that hold one: the primary border and a soft halo, one and a
	 * half times `--focus-ring-width` (3 px).
	 */
	field:
		'outline-none focus-visible:border-primary-strong focus-visible:ring-[length:calc(var(--focus-ring-width)*1.5)] focus-visible:ring-primary/20',
	/**
	 * A link or button whose `::after` covers a card, so the whole card is its target: the control
	 * ring, drawn around that `::after`, which the component places and rounds as the card.
	 */
	stretched:
		'outline-none focus-visible:after:outline-[length:var(--focus-ring-width)] focus-visible:after:outline-offset-[calc(var(--focus-ring-width)+var(--focus-ring-offset))] after:outline-(color:--focus-ring-band) focus-visible:after:outline-solid focus-visible:after:ring-[length:var(--focus-ring-width)] focus-visible:after:ring-primary-strong focus-visible:after:ring-offset-[length:var(--focus-ring-offset)] focus-visible:after:ring-offset-background',
	/** Rows of lists, trees and menus: a `--focus-ring-width` ring inside the row. */
	row: 'outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-primary-strong focus-visible:ring-inset'
} as const;

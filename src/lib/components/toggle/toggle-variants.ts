/**
 * The looks of a toggle, shared by `Toggle` (with text) and `IconToggle` (an icon alone): the
 * `Button` variants that suit a control that stays pressed, and the pressed look drawn over them,
 * `Button`'s `tint`.
 * @module
 */
import type { ButtonSize, ButtonVariant } from '../button/button-variants';

/**
 * A toggle's look: the `Button` variants that suit a control that stays pressed. `default` (a
 * bordered button on a surface) and `ghost` (borderless, for toolbars) are the neutral looks a
 * pressed tint stands out from, and `art` and `floating` keep a toggle readable over game art (a game
 * page's favourite). `primary` and `tint` are left out, being filled or tinted with the primary colour
 * already, as a pressed toggle is; `danger` and the solid looks (`danger-solid`, `success-solid`,
 * `warning-solid`) are for actions, which don't stay pressed; and `link` is text, which has no pressed state.
 */
export type ToggleVariant = Extract<ButtonVariant, 'default' | 'ghost' | 'art' | 'floating'>;

/** A toggle's height, or an icon toggle's side: a control's, xs 22 px to xl 52 px. */
export type ToggleSize = ButtonSize;

/**
 * The pressed look of each variant (Ark sets `data-state="on"`), at rest and under the pointer
 * apart, so a toggle that is off while it stays focusable can leave the hover out. It is
 * `Button`'s `tint`: the primary tint with primary text, its border taking the full colour under
 * the pointer (a darker tint behind the text would take it under 4.5:1); the pressed classes
 * outweigh the variant's own hover (an attribute and a pseudo-class). Over game art the tint is
 * laid over the dark scrim, which keeps the light text readable, and the border is the full
 * colour; under the pointer the scrim darkens, as an `art` button's does. On a `floating` surface the
 * icon and text alone take the accent, so the surface stays the one beside it.
 */
export const togglePressed: Record<ToggleVariant, { rest: string; hover: string }> = {
	default: {
		rest: 'data-[state=on]:border-primary-border data-[state=on]:bg-primary-subtle data-[state=on]:text-primary-strong',
		hover:
			'data-[state=on]:hover:border-primary-strong data-[state=on]:hover:bg-primary-subtle data-[state=on]:hover:text-primary-strong'
	},
	ghost: {
		rest: 'data-[state=on]:border-primary-border data-[state=on]:bg-primary-subtle data-[state=on]:text-primary-strong',
		hover:
			'data-[state=on]:hover:border-primary-strong data-[state=on]:hover:bg-primary-subtle data-[state=on]:hover:text-primary-strong'
	},
	art: {
		rest: 'data-[state=on]:border-primary data-[state=on]:bg-linear-to-r data-[state=on]:from-primary-subtle data-[state=on]:to-primary-subtle',
		hover: ''
	},
	floating: { rest: 'data-[state=on]:text-primary-strong', hover: '' }
};

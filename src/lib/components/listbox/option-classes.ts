/**
 * The states of an option in a list to choose from, the same in `Listbox`, `Select` and
 * `Combobox`: the chosen option is tinted primary beside its check, the highlighted option (the one
 * the pointer or the keyboard is on) takes the hover fill, and a disabled option is dimmed. Each
 * component lays its options out itself and adds these classes, and the ring of the option the
 * keyboard highlights (`highlightRing` in the lists that open).
 * @module
 */

/**
 * The option's state classes. The chosen tint is a background image, so it lays over the
 * highlighted option's fill rather than replacing it: an option both chosen and highlighted shows
 * both, and the highlight never disappears onto the chosen option.
 */
export const optionStateClasses =
	'data-highlighted:bg-hover data-highlighted:text-fg data-[state=checked]:bg-linear-to-r data-[state=checked]:from-primary-subtle data-[state=checked]:to-primary-subtle data-disabled:pointer-events-none data-disabled:opacity-50';

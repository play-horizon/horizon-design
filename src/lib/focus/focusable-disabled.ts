/**
 * A control that is off but stays focusable and hoverable, as `IconButton` is when disabled: the
 * attributes a component spreads, last, onto a button an Ark part would otherwise disable natively
 * (`disabled`, which takes it out of the Tab order and drops the focus to the page when it turns
 * off while focused). Spread after Ark's props, they drop the native `disabled`, mark the control
 * `aria-disabled` and stop its clicks (a key press clicks a button too) before Ark's handlers, the
 * app's or its ancestors' see them, so it still does nothing; the control's own capture-phase click
 * handler, if it has one, is passed in and runs only while the control is on. The control is styled
 * off by `aria-disabled:`; its tooltip still shows on hover and focus, naming it.
 * @module
 */

// A type, not an interface, so it spreads into an element's attributes, which have index signatures.
/** The attributes of a control that is off when `disabled`, keeping it focusable; see the module. */
export type FocusableDisabled = {
	/** Never the native attribute, which would take the control out of the Tab order. */
	disabled: false;
	/** Tells assistive technology the control is off. */
	'aria-disabled': true | undefined;
	/** Stops the click of a control that is off, in the capture phase, before anything sees it. */
	onclickcapture: (event: MouseEvent) => void;
};

/**
 * The attributes that keep a control focusable while it is off; see the module. `onclickcapture`
 * is the control's own capture-phase click handler (the app's, merged with Ark's), which these
 * attributes replace: it runs only while the control is on.
 *
 * @example
 * <Carousel.PrevTrigger>
 * 	{#snippet asChild(props)}
 * 		{@const { disabled, ...attributes } = props()}
 * 		<button {...attributes} {...focusableDisabled(Boolean(disabled))}>…</button>
 * 	{/snippet}
 * </Carousel.PrevTrigger>
 */
export function focusableDisabled(
	disabled: boolean,
	onclickcapture?: (event: MouseEvent) => void
): FocusableDisabled {
	return {
		disabled: false,
		'aria-disabled': disabled || undefined,
		onclickcapture(event) {
			if (!disabled) {
				onclickcapture?.(event);
				return;
			}
			event.preventDefault();
			event.stopImmediatePropagation();
		}
	};
}

/**
 * `attributes` (a control's merged props, the app's included) with `focusableDisabled`'s spread
 * over them: their own capture-phase click handler runs only while the control is on, so a click
 * on a control that is off reaches none of them. Prefer it to merging `focusableDisabled` with
 * `mergeProps`, which would call every handler of the chain.
 *
 * @example
 * <button {...withFocusableDisabled(mergeProps(tooltipProps, rest), disabled)}>…</button>
 */
export function withFocusableDisabled<Attributes extends object>(
	attributes: Attributes,
	disabled: boolean
): Attributes & FocusableDisabled {
	const capture = 'onclickcapture' in attributes ? attributes.onclickcapture : undefined;
	const onclickcapture =
		typeof capture === 'function' ? (event: MouseEvent) => capture(event) : undefined;
	return { ...attributes, ...focusableDisabled(disabled, onclickcapture) };
}

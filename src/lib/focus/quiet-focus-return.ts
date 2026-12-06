/**
 * Focus given back without a focus ring after an overlay is closed with the pointer. When a menu,
 * a select or a dialog closes, Ark gives the focus back (to the trigger, or to what had it) by
 * script, and a script focus inherits `:focus-visible` from the element that had the focus before:
 * a menu's content, or a text field, which always shows it. So a click that closes the overlay
 * would leave a ring on the trigger, which the kit draws only for the keyboard. A component that
 * closes an overlay creates one `QuietFocusReturn`, listens with its handlers on the document and
 * calls `arm` when the overlay closes: if the last input was the pointer, the next element to take
 * the focus is focused again without the ring. A keyboard close keeps the ring, and a text field
 * keeps it too (it always shows one).
 *
 * ```svelte
 * <svelte:document
 * 	onpointerdowncapture={focusReturn.onpointerdown}
 * 	onkeydowncapture={focusReturn.onkeydown}
 * 	onfocusincapture={focusReturn.onfocusin}
 * />
 * ```
 * @module
 */

/** Gives the focus back without a ring after a close made with the pointer; see the module. */
export class QuietFocusReturn {
	#lastInput: 'pointer' | 'keyboard' = 'keyboard';
	#armed = false;

	/**
	 * Called when the overlay closes: the next element to take the focus loses its ring if the
	 * last input was the pointer. Ark may give the focus back a microtask or a frame later, so the
	 * choice waits for that focus, by which time the input that closed the overlay is recorded.
	 */
	arm = (): void => {
		this.#armed = true;
	};

	/** The document's `pointerdown` handler, in the capture phase. */
	onpointerdown = (): void => {
		this.#lastInput = 'pointer';
	};

	/** The document's `keydown` handler, in the capture phase. */
	onkeydown = (): void => {
		this.#lastInput = 'keyboard';
	};

	/** The document's `focusin` handler, in the capture phase. */
	onfocusin = (event: FocusEvent): void => {
		if (!this.#armed) return;
		this.#armed = false;
		const target = event.target;
		// `:read-write` matches the fields text is typed into, which keep their ring.
		if (
			this.#lastInput !== 'pointer' ||
			!(target instanceof HTMLElement) ||
			target.matches(':read-write')
		) {
			return;
		}
		// Focusing again inside the focus event would run before Ark has finished its own handlers.
		queueMicrotask(() => {
			if (document.activeElement !== target || !target.matches(':focus-visible')) return;
			// Focusing the element that has the focus does nothing: it must lose it first.
			target.blur();
			target.focus({ preventScroll: true, focusVisible: false });
		});
	};
}

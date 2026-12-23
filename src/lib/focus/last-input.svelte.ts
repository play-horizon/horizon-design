/**
 * Whether the last input came from keys (a keyboard, a remote, a game controller mapped to keys) or
 * from the pointer. The browser's `:focus-visible` can't say it for what a list or a menu
 * highlights: the focus stays on the list, or on its text field, while the highlight moves. A
 * component creates one `LastInput` and listens with its handlers; what it draws for the keyboard
 * alone reads `keyboard`.
 *
 * ```svelte
 * <svelte:document onpointerdowncapture={input.onpointerdown} onkeydowncapture={input.onkeydown} />
 * ```
 * @module
 */

/** Whether the keys or the pointer were used last; see the module. */
export class LastInput {
	#keyboard = $state(true);

	/** Whether the last input came from keys; it did until the pointer is used. */
	get keyboard(): boolean {
		return this.#keyboard;
	}

	/** The document's `pointerdown` handler, in the capture phase. */
	onpointerdown = (): void => {
		this.#keyboard = false;
	};

	/** The document's `keydown` handler, in the capture phase. */
	onkeydown = (): void => {
		this.#keyboard = true;
	};

	/**
	 * The `pointermove` handler of a list the pointer highlights the options of. A move of no
	 * distance isn't the user's: the list appeared or scrolled under a pointer at rest.
	 */
	onpointermove = (event: PointerEvent): void => {
		if (event.movementX !== 0 || event.movementY !== 0) this.#keyboard = false;
	};
}

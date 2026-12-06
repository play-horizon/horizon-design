/**
 * `focusInputOnFramePress`, the `pointerdown` listener of a field's frame (`fieldVariants` with
 * `frame`: `Input`, `NumberInput`), a pointer's convenience only, as the keyboard reaches the
 * input itself: a press on the frame itself, its border or padding rather than
 * the input or a control inside it, focuses the frame's input, as a press on the input would, so
 * the whole frame is the field's target (under the touch density, 48 px tall). A frame carries
 * `data-field-frame`, which marks it as such for the kit's tests.
 * @module
 */

/**
 * Focuses the input of the frame the event's handler is on, when the press landed on the frame
 * itself and the input can take the focus; the press's own focus change is cancelled, so the
 * focus doesn't leave for the page first. A press on anything inside the frame is left alone.
 */
export function focusInputOnFramePress(event: PointerEvent): void {
	const frame = event.currentTarget;
	if (!(frame instanceof HTMLElement) || event.target !== frame) return;
	const input = frame.querySelector('input');
	if (!input || input.disabled) return;
	event.preventDefault();
	input.focus();
}

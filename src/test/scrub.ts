/**
 * Drags a number's scrubber (an axis's letter, a number's name) in the unit tests, whose jsdom has
 * no pointer to lock and gives a mouse event no movement ({@link scrub}).
 * @module
 */
import { fireEvent } from '@testing-library/svelte';

/** Presses `scrubber`, moves the pointer sideways by `steps` moves with `modifier` held, and lets go. */
export async function scrub(
	scrubber: Element,
	steps: number,
	modifier: { shiftKey?: boolean; altKey?: boolean } = {}
) {
	await fireEvent.mouseDown(scrubber, { button: 0 });
	// The scrubber starts listening in the frame after the press.
	await new Promise((resolve) => requestAnimationFrame(resolve));
	for (let move = 0; move < Math.abs(steps); move++) {
		const event = new MouseEvent('mousemove', { bubbles: true, ...modifier });
		Object.defineProperties(event, {
			movementX: { value: 4 * Math.sign(steps) },
			movementY: { value: 0 }
		});
		await fireEvent(document, event);
	}
	await fireEvent.mouseUp(document);
}

/**
 * Drags a number's scrubber (an axis's letter, a number's name) in the unit tests, whose jsdom has
 * no pointer to lock and gives a mouse event no movement ({@link scrub}).
 * @module
 */
import { fireEvent } from '@testing-library/svelte';

/**
 * Presses `scrubber`, moves the pointer sideways by `steps` moves with `modifier` held (several counts
 * follow one another, a negative one going back), and lets go, in the scrubber's document.
 */
export async function scrub(
	scrubber: Element,
	steps: number | number[],
	modifier: { shiftKey?: boolean; altKey?: boolean } = {}
) {
	await pressScrubber(scrubber);
	await moveScrubber(steps, modifier, scrubber.ownerDocument);
	await fireEvent.mouseUp(scrubber.ownerDocument);
}

/** Presses `scrubber`, which starts listening in the frame after. */
export async function pressScrubber(scrubber: Element) {
	await fireEvent.mouseDown(scrubber, { button: 0 });
	await new Promise((resolve) => requestAnimationFrame(resolve));
}

/** Moves the pointer sideways by `steps` moves with `modifier` held, as {@link scrub} does, over `over`. */
export async function moveScrubber(
	steps: number | number[],
	modifier: { shiftKey?: boolean; altKey?: boolean } = {},
	over = document
) {
	for (const count of [steps].flat()) {
		for (let move = 0; move < Math.abs(count); move++) {
			const event = new MouseEvent('mousemove', { bubbles: true, ...modifier });
			Object.defineProperties(event, {
				movementX: { value: 4 * Math.sign(count) },
				movementY: { value: 0 }
			});
			await fireEvent(over, event);
		}
	}
}

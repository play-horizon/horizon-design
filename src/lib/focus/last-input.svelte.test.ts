/**
 * Tests of `LastInput`: the keys count until the pointer is pressed or moved over the list, and
 * again from the next key; a move of no distance, such as a list opening under a pointer at rest,
 * isn't the pointer's.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { LastInput } from './last-input.svelte.js';

/** A pointer's move, by `movementX` pixels. */
function move(movementX: number): PointerEvent {
	return new PointerEvent('pointermove', { movementX, movementY: 0 });
}

describe('LastInput', () => {
	it('tells the keys from the pointer', () => {
		const input = new LastInput();
		expect(input.keyboard).toBe(true);
		input.onpointerdown();
		expect(input.keyboard).toBe(false);
		input.onkeydown();
		expect(input.keyboard).toBe(true);
		input.onpointermove(move(3));
		expect(input.keyboard).toBe(false);
	});

	it('takes a move of no distance for a pointer at rest', () => {
		const input = new LastInput();
		input.onpointermove(move(0));
		expect(input.keyboard).toBe(true);
	});
});

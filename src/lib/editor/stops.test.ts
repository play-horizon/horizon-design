/**
 * Tests of where a new stop goes along a line: the middle of the widest gap, the ends included,
 * and no place when every gap is too narrow. Expected values worked out by hand.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { newStopPlace } from './stops';

describe('newStopPlace', () => {
	it('takes the middle of the widest gap, the ends included', () => {
		// Gaps: 0.25 from the start, 0.5 between the stops, 0.25 to the end.
		expect(newStopPlace([{ at: 0.25 }, { at: 0.75 }], 0.01)).toEqual({ at: 0.5, index: 1 });
		// Gaps of 0.5 from the start and to the end: the first of the widest.
		expect(newStopPlace([{ at: 0.5 }], 0.01)).toEqual({ at: 0.25, index: 0 });
		expect(newStopPlace([{ at: 0.9 }], 0.01)).toEqual({ at: 0.45, index: 0 });
		expect(newStopPlace([{ at: 0 }], 0.01)).toEqual({ at: 0.5, index: 1 });
	});

	it('finds no place when every gap is too narrow', () => {
		const packed = [0, 0.25, 0.5, 0.75, 1].map((at) => ({ at }));
		expect(newStopPlace(packed, 0.1)).toEqual({ at: 0.125, index: 1 });
		expect(newStopPlace(packed, 0.13)).toBeNull();
	});
});

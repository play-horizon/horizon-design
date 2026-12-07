/**
 * Tests of a curve's arithmetic: the value between, before and after the points, and a point moved
 * within its neighbours and the value range. Expected values worked out by hand.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { movePoint, valueAt, type CurvePoint } from './curve';

const points: CurvePoint[] = [
	{ at: 0.25, value: 2 },
	{ at: 0.75, value: 4 }
];
const bounds = { min: 0, max: 5, gap: 0.01 };

describe('valueAt', () => {
	it('changes linearly between two points', () => {
		// A quarter of the way from 0.25 to 0.75: 2 + (4 − 2) / 4.
		expect(valueAt(points, 0.375)).toBe(2.5);
		expect(valueAt(points, 0.25)).toBe(2);
		expect(valueAt(points, 0.75)).toBe(4);
	});

	it("keeps the end points' values beyond them", () => {
		expect(valueAt(points, 0)).toBe(2);
		expect(valueAt(points, 1)).toBe(4);
	});
});

describe('movePoint', () => {
	it('moves a point where it is asked to', () => {
		expect(movePoint(points, 0, { at: 0.5, value: 3 }, bounds)).toEqual([
			{ at: 0.5, value: 3 },
			{ at: 0.75, value: 4 }
		]);
	});

	it('keeps a point short of its neighbours, inside the line and the value range', () => {
		expect(movePoint(points, 0, { at: 0.9, value: 9 }, bounds)).toEqual([
			{ at: 0.74, value: 5 },
			{ at: 0.75, value: 4 }
		]);
		expect(movePoint(points, 0, { at: -1, value: -1 }, bounds)).toEqual([
			{ at: 0, value: 0 },
			{ at: 0.75, value: 4 }
		]);
		expect(movePoint(points, 1, { at: 2, value: 1 }, bounds)).toEqual([
			{ at: 0.25, value: 2 },
			{ at: 1, value: 1 }
		]);
	});
});

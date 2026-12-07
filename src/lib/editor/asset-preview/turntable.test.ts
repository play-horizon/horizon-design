/**
 * Tests of the turntable's arithmetic: angles kept in one turn, the turn over time and under a
 * drag, and the whole degrees announced. Expected values worked out by hand.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { angleAfter, angleAfterDrag, normalizeAngle, wholeDegrees } from './turntable';

describe('the turntable', () => {
	it('keeps an angle within one turn', () => {
		expect(normalizeAngle(3 * Math.PI)).toBeCloseTo(Math.PI, 12);
		expect(normalizeAngle(-Math.PI / 2)).toBeCloseTo((3 * Math.PI) / 2, 12);
		expect(normalizeAngle(0)).toBe(0);
	});

	it('turns over time', () => {
		// A quarter of a 12-second turn in 3 seconds.
		expect(angleAfter(0, 3000, 12)).toBeCloseTo(Math.PI / 2, 12);
		expect(angleAfter((3 * Math.PI) / 2, 6000, 12)).toBeCloseTo(Math.PI / 2, 12);
	});

	it('turns once across the width of a drag', () => {
		expect(angleAfterDrag(0, 100, 400)).toBeCloseTo(Math.PI / 2, 12);
		expect(angleAfterDrag(0, -100, 400)).toBeCloseTo((3 * Math.PI) / 2, 12);
		expect(angleAfterDrag(1, 50, 0)).toBe(1);
	});

	it('announces whole degrees from 0 to 359', () => {
		expect(wholeDegrees(Math.PI / 2)).toBe(90);
		expect(wholeDegrees(-Math.PI / 2)).toBe(270);
		// 359.9° rounds to 360°, which is 0°.
		expect(wholeDegrees((359.9 / 180) * Math.PI)).toBe(0);
	});
});

/**
 * Tests of a gradient's arithmetic: the colour at a point between, before and after the stops, and
 * the CSS that shows the gradient. Expected values worked out by hand.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { colorAt, gradientCss, type GradientStop } from './gradient';

const red = { r: 1, g: 0, b: 0, a: 1 };
const clearBlue = { r: 0, g: 0, b: 1, a: 0 };
const stops: GradientStop[] = [
	{ at: 0.25, color: red },
	{ at: 0.75, color: clearBlue }
];

describe('colorAt', () => {
	it('changes linearly between two stops', () => {
		// A quarter of the way from 0.25 to 0.75.
		expect(colorAt(stops, 0.375)).toEqual({ r: 0.75, g: 0, b: 0.25, a: 0.75 });
		expect(colorAt(stops, 0.25)).toEqual(red);
		expect(colorAt(stops, 0.75)).toEqual(clearBlue);
	});

	it("keeps the end stops' colours beyond them", () => {
		expect(colorAt(stops, 0)).toEqual(red);
		expect(colorAt(stops, 1)).toEqual(clearBlue);
		expect(colorAt([{ at: 0.5, color: red }], 0.9)).toEqual(red);
	});
});

describe('gradientCss', () => {
	it('writes each stop at its point', () => {
		expect(gradientCss(stops)).toBe(
			'linear-gradient(to right, rgb(255 0 0 / 1) 25%, rgb(0 0 255 / 0) 75%)'
		);
	});

	it('writes one stop as a plain colour', () => {
		expect(gradientCss([{ at: 0.5, color: red }])).toBe(
			'linear-gradient(to right, rgb(255 0 0 / 1) 50%, rgb(255 0 0 / 1) 50%)'
		);
	});
});

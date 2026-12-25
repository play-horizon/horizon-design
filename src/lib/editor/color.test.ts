/**
 * Tests of the editor kit's colours: a colour goes through Ark's `Color` and back unchanged, is
 * written as CSS, is compared as it looks, and mixes channel by channel.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { cssColor, fromPickerColor, isSameColor, mixColors, toPickerColor } from './color';

describe('colours', () => {
	it("go through Ark's Color and back", () => {
		const color = { r: 1, g: 0.5, b: 0, a: 0.25 };
		const picker = toPickerColor(color);
		// Ark keeps the channels unrounded, so nothing is lost on the way.
		expect(picker.toString('rgba')).toBe('rgba(255, 127.5, 0, 0.25)');
		expect(fromPickerColor(picker)).toEqual(color);
	});

	it('are written as CSS', () => {
		expect(cssColor({ r: 1, g: 0.5, b: 0, a: 0.25 })).toBe('rgb(255 127.5 0 / 0.25)');
	});

	it('are the same when no channel differs by half an 8-bit step', () => {
		const grey = { r: 0.5, g: 0.5, b: 0.5, a: 1 };
		// Half a step is 0.00196.
		expect(isSameColor(grey, { ...grey, b: 0.5019 })).toBe(true);
		expect(isSameColor(grey, { ...grey, b: 0.502 })).toBe(false);
		expect(isSameColor(grey, { ...grey, a: 0.99 })).toBe(false);
	});

	it('mix channel by channel', () => {
		const black = { r: 0, g: 0, b: 0, a: 1 };
		const clear = { r: 1, g: 0.5, b: 0, a: 0 };
		expect(mixColors(black, clear, 0.25)).toEqual({ r: 0.25, g: 0.125, b: 0, a: 0.75 });
		expect(mixColors(black, clear, 0)).toEqual(black);
		expect(mixColors(black, clear, 1)).toEqual(clear);
	});
});

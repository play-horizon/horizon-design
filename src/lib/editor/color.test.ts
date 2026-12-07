/**
 * Tests of the editor kit's colours: a colour goes through Ark's `Color` and back unchanged, is
 * written as CSS, and mixes channel by channel.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { cssColor, fromPickerColor, mixColors, toPickerColor } from './color';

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

	it('mix channel by channel', () => {
		const black = { r: 0, g: 0, b: 0, a: 1 };
		const clear = { r: 1, g: 0.5, b: 0, a: 0 };
		expect(mixColors(black, clear, 0.25)).toEqual({ r: 0.25, g: 0.125, b: 0, a: 0.75 });
		expect(mixColors(black, clear, 0)).toEqual(black);
		expect(mixColors(black, clear, 1)).toEqual(clear);
	});
});

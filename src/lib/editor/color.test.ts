/**
 * Tests of the editor kit's colours: a colour goes through Ark's `Color` and back unchanged.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { fromPickerColor, toPickerColor } from './color';

describe('colours', () => {
	it("go through Ark's Color and back", () => {
		const color = { r: 1, g: 0.5, b: 0, a: 0.25 };
		const picker = toPickerColor(color);
		// Ark keeps the channels unrounded, so nothing is lost on the way.
		expect(picker.toString('rgba')).toBe('rgba(255, 127.5, 0, 0.25)');
		expect(fromPickerColor(picker)).toEqual(color);
	});
});

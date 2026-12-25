/**
 * Tests of the hue and opacity sliders' keys: each key's steps, the side arrows swapped right to
 * left, a channel moved within its range on whole steps, and a move too short to change a dull
 * colour going on to the next one.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { parseColor } from '@ark-ui/svelte';
import { sliderSteps, stepChannel } from './slider-keys';

const press = (key: string, shiftKey = false) => ({ key, shiftKey });

describe('sliderSteps', () => {
	it('gives each key its steps', () => {
		expect(sliderSteps(press('ArrowRight'), false)).toBe(1);
		expect(sliderSteps(press('ArrowUp'), false)).toBe(1);
		expect(sliderSteps(press('ArrowLeft'), false)).toBe(-1);
		expect(sliderSteps(press('ArrowDown'), false)).toBe(-1);
		expect(sliderSteps(press('ArrowRight', true), false)).toBe(10);
		expect(sliderSteps(press('ArrowDown', true), false)).toBe(-10);
		expect(sliderSteps(press('PageUp'), false)).toBe(10);
		expect(sliderSteps(press('PageDown'), false)).toBe(-10);
		expect(sliderSteps(press('Home'), false)).toBe(-Infinity);
		expect(sliderSteps(press('End'), false)).toBe(Infinity);
		expect(sliderSteps(press('Tab'), false)).toBeUndefined();
	});

	it('swaps the side arrows right to left, and them alone', () => {
		expect(sliderSteps(press('ArrowRight'), true)).toBe(-1);
		expect(sliderSteps(press('ArrowLeft'), true)).toBe(1);
		expect(sliderSteps(press('ArrowUp'), true)).toBe(1);
		expect(sliderSteps(press('End'), true)).toBe(Infinity);
	});
});

describe('stepChannel', () => {
	const hueAfter = (color: string, steps: number, format: 'hsba' | 'rgba' = 'hsba') =>
		stepChannel(parseColor(color).toFormat('hsba'), 'hue', steps, format).getChannelValue('hue');
	const alphaAfter = (color: string, steps: number) =>
		stepChannel(parseColor(color).toFormat('hsba'), 'alpha', steps, 'rgba').getChannelValue(
			'alpha'
		);

	it('moves the hue by degrees, on whole ones, from 0 to 360', () => {
		expect(hueAfter('hsba(210, 50%, 50%, 1)', 1)).toBe(211);
		expect(hueAfter('hsba(210, 50%, 50%, 1)', -10)).toBe(200);
		expect(hueAfter('hsba(4, 50%, 50%, 1)', -10)).toBe(0);
		expect(hueAfter('hsba(210, 50%, 50%, 1)', Infinity)).toBe(360);
		expect(hueAfter('hsba(210, 50%, 50%, 1)', -Infinity)).toBe(0);
		// #737efa's hue is 235.11°.
		expect(hueAfter('#737efa', 1)).toBe(236);
	});

	it('moves the opacity by hundredths, from 0 to 1', () => {
		expect(alphaAfter('rgba(51, 102, 153, 0.5)', 1)).toBe(0.51);
		expect(alphaAfter('rgba(51, 102, 153, 0.5)', -10)).toBe(0.4);
		expect(alphaAfter('rgba(51, 102, 153, 0.95)', 10)).toBe(1);
		expect(alphaAfter('rgba(51, 102, 153, 0.5)', -Infinity)).toBe(0);
	});

	it('goes on to the next hue the format can hold', () => {
		// #2a2d33 is hue 220 with 9 levels between its channels, 6.67° each: green, 3 levels over red,
		// drops to 2 (2.5 rounds down) past 223.33°, at 224°.
		expect(hueAfter('#2a2d33', 1, 'rgba')).toBe(224);
	});

	it('moves the hue of a grey, the same colour at every hue, by its steps', () => {
		expect(hueAfter('#808080', 1, 'rgba')).toBe(1);
		expect(hueAfter('hsba(210, 0%, 50%, 1)', -10, 'rgba')).toBe(200);
		expect(hueAfter('hsba(210, 0%, 50%, 1)', Infinity, 'rgba')).toBe(360);
	});
});

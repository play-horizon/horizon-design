/**
 * Tests of the colour formats: each format written from known colours (hand-converted), with and
 * without its alpha, a colour made opaque, two colours compared in a format, and the hex a person
 * types read back, opaque when it gives no alpha.
 * @module
 */
import { describe, expect, it } from 'vitest';
import { parseColor } from '@ark-ui/svelte';
import { formatColor, isSameColor, parseHex, toOpaque } from './formats';

describe('formatColor', () => {
	it('writes an opaque colour with FF as its alpha', () => {
		// #3B82F6: red 59, green 130, blue 246; hue 217°, HSL saturation 91%, lightness 60%;
		// HSB saturation 76%, brightness 96%.
		const blue = parseColor('#3b82f6');
		expect(formatColor(blue, 'hexa')).toBe('#3B82F6FF');
		expect(formatColor(blue, 'rgba')).toBe('rgba(59, 130, 246, 1)');
		expect(formatColor(blue, 'hsla')).toBe('hsla(217, 91%, 60%, 1)');
		expect(formatColor(blue, 'hsba')).toBe('hsba(217, 76%, 96%, 1)');
	});

	it('writes the alpha in every format', () => {
		// Alpha 0x80 = 128/255 = 0.502, written 0.5.
		const translucent = parseColor('#ff000080');
		expect(formatColor(translucent, 'hexa')).toBe('#FF000080');
		expect(formatColor(translucent, 'rgba')).toBe('rgba(255, 0, 0, 0.5)');
		expect(formatColor(translucent, 'hsla')).toBe('hsla(0, 100%, 50%, 0.5)');
	});

	it('leaves the alpha out of every format without opacity', () => {
		const blue = parseColor('#3b82f680');
		expect(formatColor(blue, 'hexa', false)).toBe('#3B82F6');
		expect(formatColor(blue, 'rgba', false)).toBe('rgb(59, 130, 246)');
		expect(formatColor(blue, 'hsla', false)).toBe('hsl(217, 91%, 60%)');
		expect(formatColor(blue, 'hsba', false)).toBe('hsb(217, 76%, 96%)');
	});
});

describe('toOpaque', () => {
	it('gives the colour an alpha of 1, and leaves its channels', () => {
		expect(toOpaque(parseColor('#3b82f680')).toString('hexa')).toBe('#3B82F6FF');
		expect(toOpaque(parseColor('hsba(0, 100%, 50%, 0)')).toString('hexa')).toBe('#800000FF');
	});
});

describe('isSameColor', () => {
	it('compares two colours as the format holds them', () => {
		const black = parseColor('#000000');
		const saturatedBlack = parseColor('hsba(0, 100%, 0%, 1)');
		expect(isSameColor(black, saturatedBlack, 'rgba')).toBe(true);
		expect(isSameColor(black, saturatedBlack, 'hsba')).toBe(false);
		expect(isSameColor(black, parseColor('#00000080'), 'rgba')).toBe(false);
		// 0x80 is 128 of 255, 0.50196, which 0.5 is written as too; 0x7F isn't.
		const half = parseColor('rgba(0, 0, 0, 0.5)');
		expect(isSameColor(half, parseColor('#00000080'), 'rgba')).toBe(true);
		expect(isSameColor(half, parseColor('#0000007f'), 'rgba')).toBe(false);
	});
});

describe('parseHex', () => {
	it('reads 3, 4, 6 and 8 digits, with or without #, opaque without alpha digits', () => {
		expect(parseHex('3b82f6')?.toString('hexa')).toBe('#3B82F6FF');
		expect(parseHex('#3B82F6')?.toString('hexa')).toBe('#3B82F6FF');
		expect(parseHex('#3b82f640')?.toString('hexa')).toBe('#3B82F640');
		expect(parseHex('#abc')?.toString('hexa')).toBe('#AABBCCFF');
		expect(parseHex('abc8')?.toString('hexa')).toBe('#AABBCC88');
	});

	it('refuses anything else', () => {
		for (const text of ['', '#', '#12', '#12345', '#1234567', 'blue', '#ggg', 'rgba(0, 0, 0, 1)']) {
			expect(parseHex(text), text).toBeUndefined();
		}
	});
});

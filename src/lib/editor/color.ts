/**
 * The editor kit's colours: a colour as the kit's editors read and write it, sRGB channels and
 * alpha from 0 to 1 (`RgbaColor`), converted to and from Ark's `Color` for `ColorPicker`, written
 * as CSS to show it (the colour is the user's content, not the kit's), compared, and mixed.
 * @module
 */
import { parseColor, type ColorPickerColor } from '@ark-ui/svelte/color-picker';

/** A colour: sRGB channels and alpha, each from 0 to 1. */
export interface RgbaColor {
	r: number;
	g: number;
	b: number;
	a: number;
}

/** A colour as Ark's `Color`, for `ColorPicker`. Ark keeps the channels unrounded. */
export function toPickerColor({ r, g, b, a }: RgbaColor): ColorPickerColor {
	return parseColor(`rgba(${r * 255}, ${g * 255}, ${b * 255}, ${a})`);
}

/** Ark's `Color` as a colour of the kit. */
export function fromPickerColor(color: ColorPickerColor): RgbaColor {
	const rgba = color.toFormat('rgba');
	return {
		r: rgba.getChannelValue('red') / 255,
		g: rgba.getChannelValue('green') / 255,
		b: rgba.getChannelValue('blue') / 255,
		a: rgba.getChannelValue('alpha')
	};
}

/** Whether two colours look the same: no channel differs by half a step of an 8-bit one. */
export function isSameColor(one: RgbaColor, other: RgbaColor): boolean {
	const channels = ['r', 'g', 'b', 'a'] as const;
	return channels.every((channel) => Math.abs(one[channel] - other[channel]) < 0.5 / 255);
}

/** The colour as CSS, to show it: `rgb(255 128 0 / 0.5)`. */
export function cssColor({ r, g, b, a }: RgbaColor): string {
	return `rgb(${r * 255} ${g * 255} ${b * 255} / ${a})`;
}

/** The colour `amount` of the way from `from` to `to` (0 gives `from`, 1 `to`), by channel. */
export function mixColors(from: RgbaColor, to: RgbaColor, amount: number): RgbaColor {
	const mix = (start: number, end: number) => start + (end - start) * amount;
	return { r: mix(from.r, to.r), g: mix(from.g, to.g), b: mix(from.b, to.b), a: mix(from.a, to.a) };
}

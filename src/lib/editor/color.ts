/**
 * The editor kit's colours: a colour as the kit's editors read and write it, sRGB channels and
 * alpha from 0 to 1 (`RgbaColor`), converted to and from Ark's `Color` for `ColorPicker`.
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

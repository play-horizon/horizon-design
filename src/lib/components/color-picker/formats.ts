/**
 * The colour formats `ColorPicker` writes a colour in: 8-digit hex (the alpha always written, `FF`
 * when opaque), `rgba()`, `hsla()` and `hsba()`, rounded for reading (with the rounding it
 * announces its channels with), or each without its alpha; a colour made opaque; whether two colours
 * are the same one in a format; and the hex text a person types, read back into a colour.
 * @module
 */
import { parseColor, type ColorPickerColor } from '@ark-ui/svelte';

/** A format the picker can show a colour in. */
export type ColorFormat = 'hexa' | 'rgba' | 'hsla' | 'hsba';

/**
 * Rounds to at most `digits` decimals, without trailing zeros: the values written and announced.
 *
 * @example round(98.0392, 0) // 98
 */
export function round(value: number, digits = 0): number {
	const scale = 10 ** digits;
	return Math.round(value * scale) / scale;
}

/**
 * `color` written in `format`: `#RRGGBBAA` in capitals, or a CSS function with whole channels and
 * the alpha to two decimals. Without `opacity`, the alpha is left out: `#RRGGBB`, `rgb()`, `hsl()`
 * and `hsb()`.
 *
 * @example formatColor(parseColor('#3b82f6'), 'rgba') // 'rgba(59, 130, 246, 1)'
 * @example formatColor(parseColor('#3b82f6'), 'rgba', false) // 'rgb(59, 130, 246)'
 */
export function formatColor(color: ColorPickerColor, format: ColorFormat, opacity = true): string {
	const alpha = round(color.getChannelValue('alpha'), 2);
	const write = (name: string, channels: string) =>
		opacity ? `${name}a(${channels}, ${alpha})` : `${name}(${channels})`;
	switch (format) {
		case 'hexa':
			return color.toString(opacity ? 'hexa' : 'hex');
		case 'rgba': {
			const rgb = color.toFormat('rgba');
			const [red, green, blue] = (['red', 'green', 'blue'] as const).map((channel) =>
				round(rgb.getChannelValue(channel))
			);
			return write('rgb', `${red}, ${green}, ${blue}`);
		}
		case 'hsla': {
			const hsl = color.toFormat('hsla');
			const [hue, saturation, lightness] = (['hue', 'saturation', 'lightness'] as const).map(
				(channel) => round(hsl.getChannelValue(channel))
			);
			return write('hsl', `${hue}, ${saturation}%, ${lightness}%`);
		}
		case 'hsba': {
			const hsb = color.toFormat('hsba');
			const [hue, saturation, brightness] = (['hue', 'saturation', 'brightness'] as const).map(
				(channel) => round(hsb.getChannelValue(channel))
			);
			return write('hsb', `${hue}, ${saturation}%, ${brightness}%`);
		}
	}
}

/**
 * `color` with an alpha of 1.
 *
 * @example toOpaque(parseColor('#3b82f680')).toString('hexa') // '#3B82F6FF'
 */
export function toOpaque(color: ColorPickerColor): ColorPickerColor {
	return color.withChannelValue('alpha', 1);
}

/**
 * Whether `a` and `b` are the same colour once in `format`, whatever the format each is in: a colour
 * is held in `rgba` with whole channels, so close HSB colours can be the same one there. The alpha
 * is compared as the hex digits write it, since a step in HSB rounds the one read from them.
 *
 * @example isSameColor(parseColor('hsb(0, 100%, 0%)'), parseColor('#000'), 'rgba') // true
 */
export function isSameColor(
	a: ColorPickerColor,
	b: ColorPickerColor,
	format: Parameters<ColorPickerColor['toFormat']>[0]
): boolean {
	const alphaLevel = (color: ColorPickerColor) => Math.round(color.getChannelValue('alpha') * 255);
	const opaque = (color: ColorPickerColor) => toOpaque(color.toFormat(format));
	return alphaLevel(a) === alphaLevel(b) && opaque(a).isEqual(opaque(b));
}

/**
 * The colour a person typed as hex: 3, 4, 6 or 8 digits, with or without `#`, any case. Without
 * alpha digits, the colour is opaque. `undefined` for anything else.
 *
 * @example parseHex('3b82f6')?.toString('hexa') // '#3B82F6FF'
 */
export function parseHex(text: string): ColorPickerColor | undefined {
	const digits = text.trim().replace(/^#/, '');
	if (!/^([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(digits)) return undefined;
	return parseColor(`#${digits}`);
}

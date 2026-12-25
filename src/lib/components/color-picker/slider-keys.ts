/**
 * The keys of `ColorPicker`'s hue and opacity sliders, moved by `ColorPicker` rather than by Ark's
 * machine, which (as of zag 1.49) throws on the hue of a colour in `rgba`, the default format, and
 * clears the opacity on Page Up and Page Down.
 * @module
 */
import type { ColorPickerColor } from '@ark-ui/svelte';
import { isSameColor, round } from './formats';

/** The steps of Page Up, Page Down and an arrow with Shift. */
const largeStep = 10;

/**
 * How many steps `event`'s key moves a slider by, infinitely many for Home and End; `undefined` for
 * a key that moves nothing. Right to left, the side arrows are swapped, like the slider's ends.
 *
 * @example sliderSteps({ key: 'ArrowLeft', shiftKey: true }, false) // -10
 */
export function sliderSteps(
	event: Pick<KeyboardEvent, 'key' | 'shiftKey'>,
	rightToLeft: boolean
): number | undefined {
	const arrow = event.shiftKey ? largeStep : 1;
	switch (event.key) {
		case 'ArrowUp':
			return arrow;
		case 'ArrowDown':
			return -arrow;
		case 'ArrowRight':
			return rightToLeft ? -arrow : arrow;
		case 'ArrowLeft':
			return rightToLeft ? arrow : -arrow;
		case 'PageUp':
			return largeStep;
		case 'PageDown':
			return -largeStep;
		case 'Home':
			return -Infinity;
		case 'End':
			return Infinity;
		default:
			return undefined;
	}
}

/**
 * `color` (in HSB or HSL) with its `channel` moved by `steps`, within its range. A dull or dark
 * colour has fewer hues in `format` than there are degrees: a move too short to change it goes on
 * to the next colour `format` can hold, or the slider would never leave its place in an app that
 * stores its colours in `format`. A grey is the same colour at every hue: its hue moves by `steps`.
 *
 * @example stepChannel(parseColor('hsba(210, 50%, 50%, 1)'), 'hue', 10, 'hsba') // hue 220
 */
export function stepChannel(
	color: ColorPickerColor,
	channel: 'hue' | 'alpha',
	steps: number,
	format: Parameters<ColorPickerColor['toFormat']>[0]
): ColorPickerColor {
	const { minValue, maxValue, step } = color.getChannelRange(channel);
	const move = (value: number, by: number) => {
		const moved = Math.round(value / step + by) * step;
		return round(Math.min(Math.max(moved, minValue), maxValue), 2);
	};
	let value = move(color.getChannelValue(channel), steps);
	const first = color.withChannelValue(channel, value);
	let next = first;
	while (isSameColor(next, color, format) && value > minValue && value < maxValue) {
		value = move(value, Math.sign(steps));
		next = color.withChannelValue(channel, value);
	}
	return isSameColor(next, color, format) ? first : next;
}

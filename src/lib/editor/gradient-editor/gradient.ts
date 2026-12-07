/**
 * A colour gradient's arithmetic, for `GradientEditor`: the colour at a point, linear between the
 * stops and the end stops' colours beyond them, and the gradient as a CSS `linear-gradient`, to
 * show it.
 * @module
 */
import { cssColor, mixColors, type RgbaColor } from '../color';

/** A stop of a gradient: its point along it, from 0 to 1, and its colour. */
export interface GradientStop {
	at: number;
	color: RgbaColor;
}

/**
 * The gradient's colour at `at`: the colour between the two stops around it, changing linearly
 * from one to the other; before the first stop, the first stop's colour, and after the last, the
 * last's. `stops` is in order and holds at least one stop.
 */
export function colorAt(stops: readonly GradientStop[], at: number): RgbaColor {
	const next = stops.findIndex((stop) => stop.at >= at);
	if (next === -1) return stops[stops.length - 1].color;
	if (next === 0) return stops[0].color;
	const [from, to] = [stops[next - 1], stops[next]];
	return mixColors(from.color, to.color, (at - from.at) / (to.at - from.at));
}

/** The gradient as a CSS `linear-gradient` from left to right. */
export function gradientCss(stops: readonly GradientStop[]): string {
	const parts = stops.map((stop) => `${cssColor(stop.color)} ${stop.at * 100}%`);
	// One stop is a plain colour, which `linear-gradient` takes only twice.
	if (parts.length === 1) parts.push(parts[0]);
	return `linear-gradient(to right, ${parts.join(', ')})`;
}

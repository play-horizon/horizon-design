/**
 * A curve's arithmetic, for `CurveEditor`: a value over a line from 0 to 1, set by points and
 * linear between them (the first point's value before it, the last's after it), and a point moved
 * within its bounds (between its neighbours, inside the value range).
 * @module
 */

/** A point of a curve: where it is along the line, from 0 to 1, and its value there. */
export interface CurvePoint {
	at: number;
	value: number;
}

/**
 * The curve's value at `at`: linear between the two points around it, the first point's value
 * before it and the last's after it. `points` is in order and holds at least one point.
 */
export function valueAt(points: readonly CurvePoint[], at: number): number {
	const next = points.findIndex((point) => point.at >= at);
	if (next === -1) return points[points.length - 1].value;
	if (next === 0) return points[0].value;
	const [from, to] = [points[next - 1], points[next]];
	return from.value + ((to.value - from.value) * (at - from.at)) / (to.at - from.at);
}

/**
 * The point at `index` moved to `at` and `value`, kept `gap` away from its neighbours along the
 * line (and inside 0 to 1), and its value inside `min` to `max`; the other points stay.
 */
export function movePoint(
	points: readonly CurvePoint[],
	index: number,
	{ at, value }: CurvePoint,
	{ min, max, gap }: { min: number; max: number; gap: number }
): CurvePoint[] {
	const low = index > 0 ? points[index - 1].at + gap : 0;
	const high = index < points.length - 1 ? points[index + 1].at - gap : 1;
	const moved = {
		at: Math.min(Math.max(at, low), high),
		value: Math.min(Math.max(value, min), max)
	};
	return points.map((point, other) => (other === index ? moved : point));
}

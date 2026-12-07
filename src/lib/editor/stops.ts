/**
 * Stops along a line from 0 to 1, as `GradientEditor` and `CurveEditor` place them: where a new
 * one goes.
 * @module
 */

/**
 * Where a new stop goes along a line from 0 to 1 (a gradient's, a curve's): the middle of the
 * widest gap between two stops, or between an end and the stop nearest it (the first of the widest), with the index it takes among the
 * stops; `null` when even the widest gap is too narrow to hold a stop `minGap` from its sides.
 */
export function newStopPlace(
	stops: readonly { at: number }[],
	minGap: number
): { at: number; index: number } | null {
	const points = [0, ...stops.map((stop) => stop.at), 1];
	let index = 0;
	for (let gap = 1; gap < points.length - 1; gap++) {
		if (points[gap + 1] - points[gap] > points[index + 1] - points[index]) index = gap;
	}
	const width = points[index + 1] - points[index];
	return width / 2 < minGap ? null : { at: points[index] + width / 2, index };
}

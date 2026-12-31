/**
 * The place of an element within its parent, in fractions of a pixel: `offsetLeft` and `offsetWidth`
 * round to whole pixels, so what is placed from them on an element whose size isn't whole (a root
 * font size other than 16 px) shows off centre. Used by the indicators that slide to a segment.
 * @module
 */

/**
 * Added to each measure, in CSS pixels. Computed styles are rounded to six digits (`22.6667px`), and
 * a browser cuts lengths down to 1/64 of a screen pixel: a measure that falls just short of its exact
 * value would be drawn a whole screen pixel off on a screen scaled to 150%. It covers what adding the
 * measures up rounds; from 1000 px on, six digits lose more, which `exactSize` covers.
 */
const ROUNDING_MARGIN = 0.002;

/** A box, in CSS pixels, from its parent's padding box. */
export interface BoxWithin {
	left: number;
	top: number;
	width: number;
	height: number;
}

/**
 * A size at rest: the one drawn when it is the computed one but for its rounding, and else the
 * computed one, since the element is then drawn scaled.
 */
function exactSize(drawn: number, computed: string): number {
	const size = Number.parseFloat(computed);
	return Math.abs(drawn - size) < 0.01 ? drawn : size;
}

/**
 * The box of `element` from the padding box of `parent`, as absolute positions inside `parent` are
 * counted, whatever its scroll. Both have `box-sizing: border-box`. A transform that scales the
 * parent (a dialog that opens) or the element about its centre (the focus lift) doesn't change the
 * box, which is the one they have at rest.
 */
export function boxWithin(parent: HTMLElement, element: HTMLElement): BoxWithin {
	const outer = parent.getBoundingClientRect();
	if (outer.width === 0 || outer.height === 0) {
		// Drawn at a scale of 0, the first frame of an opening: only the whole-pixel box is known.
		return {
			left: element.offsetLeft,
			top: element.offsetTop,
			width: element.offsetWidth,
			height: element.offsetHeight
		};
	}
	const inner = element.getBoundingClientRect();
	const parentStyle = getComputedStyle(parent);
	const elementStyle = getComputedStyle(element);
	const width = exactSize(inner.width, elementStyle.width);
	const height = exactSize(inner.height, elementStyle.height);
	const scaleX = outer.width / exactSize(outer.width, parentStyle.width);
	const scaleY = outer.height / exactSize(outer.height, parentStyle.height);
	// Not `clientLeft` and `clientTop`, in whole pixels too: a 1 px border is 0.67 px on some screens.
	const borderLeft = Number.parseFloat(parentStyle.borderLeftWidth);
	const borderTop = Number.parseFloat(parentStyle.borderTopWidth);
	const centreX = (inner.left + inner.width / 2 - outer.left) / scaleX;
	const centreY = (inner.top + inner.height / 2 - outer.top) / scaleY;
	return {
		left: centreX - width / 2 - borderLeft + parent.scrollLeft + ROUNDING_MARGIN,
		top: centreY - height / 2 - borderTop + parent.scrollTop + ROUNDING_MARGIN,
		width: width + ROUNDING_MARGIN,
		height: height + ROUNDING_MARGIN
	};
}

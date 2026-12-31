/**
 * The window an element is in, for the code that needs that window and not the page's: a view in a
 * window of its own (`ViewWindow`) runs the page's scripts, whose observers and animation frames
 * stop while the page is hidden, and may be on another screen.
 * @module
 */

/** The window `element` is in; the page's for an element of a document shown in none. */
export function windowOf(element: Element): Window & typeof globalThis {
	return element.ownerDocument.defaultView ?? window;
}

/**
 * How many of the screen's pixels a CSS pixel takes where `canvas` is, which its drawing is sized
 * by: each window has its own.
 */
export function pixelRatioOf(canvas: HTMLCanvasElement): number {
	return windowOf(canvas).devicePixelRatio;
}

/**
 * The turntable of `AssetPreview`: what the app's renderer gives (`TurntableRenderer`, mounted on
 * the preview's canvas, and the `TurntableView` it returns), and the arithmetic of the turn (the
 * angle after some time turning, after a drag, after a key). The preview never draws a model
 * itself, so the kit depends on no engine: the app's renderer draws, the preview only turns it.
 * @module
 */

/** A model drawn on the preview's canvas, which the preview turns. */
export interface TurntableView {
	/** Draws the model turned by `angle` radians about its vertical axis (0 faces the camera). */
	setAngle(angle: number): void;
	/**
	 * The canvas's drawing size changed: it is `width` × `height` device pixels now (the preview
	 * has set the canvas's own `width` and `height`).
	 */
	resize(width: number, height: number): void;
	/** Stops drawing and releases what `mount` took; the canvas is about to go. */
	destroy(): void;
}

/** The app's renderer of a model, such as an engine's preview of a mesh or a material. */
export interface TurntableRenderer {
	/**
	 * Starts drawing the model on `canvas`, sized in device pixels, and returns the view (or a
	 * promise of it, while the model loads); a promise that rejects shows the preview's failure.
	 */
	mount(canvas: HTMLCanvasElement): TurntableView | Promise<TurntableView>;
}

/** A full turn, in radians. */
export const fullTurn = 2 * Math.PI;

/** The angle in `[0, 2π)`, the same direction as `angle`. */
export function normalizeAngle(angle: number): number {
	return ((angle % fullTurn) + fullTurn) % fullTurn;
}

/** The angle after turning for `milliseconds` at one turn per `secondsPerTurn`. */
export function angleAfter(angle: number, milliseconds: number, secondsPerTurn: number): number {
	return normalizeAngle(angle + (fullTurn * milliseconds) / (secondsPerTurn * 1000));
}

/** The angle after a drag of `pixels` across a view `width` pixels wide: one width, one turn. */
export function angleAfterDrag(angle: number, pixels: number, width: number): number {
	return width > 0 ? normalizeAngle(angle + (fullTurn * pixels) / width) : angle;
}

/** The angle in whole degrees, from 0 to 359, as the turntable's slider announces it. */
export function wholeDegrees(angle: number): number {
	return Math.round((normalizeAngle(angle) * 180) / Math.PI) % 360;
}

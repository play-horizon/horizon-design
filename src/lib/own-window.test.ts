/**
 * Tests of `pixelRatioOf`: the ratio of the window the canvas is in, not the page's.
 * @module
 */
import { afterEach, expect, it, vi } from 'vitest';
import { pixelRatioOf } from './own-window';

afterEach(() => {
	vi.unstubAllGlobals();
	document.body.replaceChildren();
});

it("is the canvas's own window's", () => {
	vi.stubGlobal('devicePixelRatio', 1);
	const frame = document.body.appendChild(document.createElement('iframe'));
	const own = frame.contentWindow as Window;
	Object.defineProperty(own, 'devicePixelRatio', { value: 2 });
	expect(pixelRatioOf(document.createElement('canvas'))).toBe(1);
	expect(pixelRatioOf(own.document.createElement('canvas'))).toBe(2);
});

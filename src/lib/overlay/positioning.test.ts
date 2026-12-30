/**
 * Tests of `overlayPositioning`: Ark's own padding while the app reserves no edge, the insets added
 * to it (or to the app's) on each side, read again each time the overlay is placed and in
 * the document it is in, the app's other options kept, and every side there for a Floating UI that copies the padding.
 * @module
 */
import { afterEach, describe, expect, it } from 'vitest';
import { overlayPositioning, type OverlayPositioning } from './positioning';

const page = () => document;

const root = document.documentElement;

afterEach(() => root.removeAttribute('style'));

/** The padding on each side, as Floating UI reads it. */
function sidesOf({ overflowPadding }: OverlayPositioning) {
	const { top, right, bottom, left } = overflowPadding as unknown as Record<string, number>;
	return { top, right, bottom, left };
}

describe('overlayPositioning', () => {
	it("keeps Ark's 8 px on every side while no edge is reserved", () => {
		expect(sidesOf(overlayPositioning(undefined, page))).toEqual({
			top: 8,
			right: 8,
			bottom: 8,
			left: 8
		});
	});

	it('adds each inset to its side', () => {
		root.style.setProperty('--overlay-inset-top', '10px');
		root.style.setProperty('--overlay-inset-right', '20px');
		root.style.setProperty('--overlay-inset-bottom', '30.5px');
		expect(sidesOf(overlayPositioning(undefined, page))).toEqual({
			top: 18,
			right: 28,
			bottom: 38.5,
			left: 8
		});
	});

	it("keeps the app's options, and adds the insets to its padding", () => {
		root.style.setProperty('--overlay-inset-left', '40px');
		const positioning = overlayPositioning(
			{ placement: 'top-start', gutter: 4, overflowPadding: 0 },
			page
		);
		expect(positioning).toMatchObject({ placement: 'top-start', gutter: 4 });
		expect(sidesOf(positioning)).toEqual({ top: 0, right: 0, bottom: 0, left: 40 });
	});

	it('gives every side to a copy made with a spread', () => {
		root.style.setProperty('--overlay-inset-top', '10px');
		const { overflowPadding } = overlayPositioning(undefined, page);
		// `@floating-ui/utils` 0.2.11 and earlier read the padding this way.
		const copy = {
			top: 0,
			right: 0,
			bottom: 0,
			left: 0,
			...(overflowPadding as unknown as object)
		};
		expect(copy).toEqual({ top: 18, right: 8, bottom: 8, left: 8 });
	});

	it('reads the insets each time the overlay is placed', () => {
		const positioning = overlayPositioning(undefined, page);
		root.style.setProperty('--overlay-inset-top', '12px');
		expect(sidesOf(positioning).top).toBe(20);
	});

	it("reads the insets of the overlay's own document", () => {
		root.style.setProperty('--overlay-inset-top', '200px');
		const frame = document.body.appendChild(document.createElement('iframe'));
		const own = frame.contentDocument as Document;
		own.documentElement.style.setProperty('--overlay-inset-top', '80px');
		expect(sidesOf(overlayPositioning(undefined, () => own)).top).toBe(88);
		frame.remove();
	});
});

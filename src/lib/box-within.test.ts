/**
 * Tests of `boxWithin`: a box in fractions of a pixel, counted from inside the parent's border and
 * from the start of what it scrolls, and the same one while the parent or the element is drawn
 * scaled.
 * @module
 */
import { expect, it, onTestFinished, vi } from 'vitest';
import { boxWithin } from './box-within.js';

/** An element of `width` by `height`, drawn at `scale` from (`left`, `top`) on the page. */
function drawn(left: number, top: number, width: number, height: number, scale = 1): HTMLElement {
	const element = document.createElement('div');
	Object.assign(element.style, { width: `${width}px`, height: `${height}px` });
	vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
		left,
		top,
		width: width * scale,
		height: height * scale
	} as DOMRect);
	// In the page: jsdom computes no style for an element outside it.
	document.body.append(element);
	onTestFinished(() => element.remove());
	return element;
}

/** A parent of 100 by 30 px, its border 1 px wide, drawn at `scale` from (10, 20). */
function parentAt(scale: number): HTMLElement {
	const parent = drawn(10, 20, 100, 30, scale);
	parent.style.border = '1px solid';
	return parent;
}

/** From (3.375, 3.375), 20.25 px wide and high, each with the margin of 0.002 px for rounding. */
const box = {
	left: expect.closeTo(3.377, 6),
	top: expect.closeTo(3.377, 6),
	width: expect.closeTo(20.252, 6),
	height: expect.closeTo(20.252, 6)
};

it('keeps the fractions of a pixel, from inside the border', () => {
	expect(boxWithin(parentAt(1), drawn(14.375, 24.375, 20.25, 20.25))).toEqual(box);
});

it('gives the same box while the parent is drawn scaled', () => {
	expect(boxWithin(parentAt(0.5), drawn(12.1875, 22.1875, 20.25, 20.25, 0.5))).toEqual(box);
});

it('gives the box at rest of an element drawn larger about its centre', () => {
	expect(boxWithin(parentAt(1), drawn(4.25, 14.25, 20.25, 20.25, 2))).toEqual(box);
});

it('counts from the start of what the parent scrolls', () => {
	const parent = parentAt(1);
	parent.scrollLeft = 15;
	parent.scrollTop = 5;
	expect(boxWithin(parent, drawn(-0.625, 19.375, 20.25, 20.25))).toEqual(box);
});

it('never falls short of the exact place because of rounded styles', () => {
	// 68/3 px, as on a screen scaled to 150%: its computed style is rounded up.
	const element = drawn(14, 24, 68 / 3, 68 / 3);
	Object.assign(element.style, { width: '22.6667px', height: '22.6667px' });
	const { left, top } = boxWithin(parentAt(1), element);
	expect(left).toBeGreaterThanOrEqual(3);
	expect(left).toBeLessThan(3.01);
	expect(top).toBeGreaterThanOrEqual(3);
	expect(top).toBeLessThan(3.01);
});

it('is exact in a parent wider than 1000 px, whose computed width keeps two decimals', () => {
	const parent = drawn(0, 0, 1103.3646, 30);
	parent.style.width = '1103.36px';
	const { left } = boxWithin(parent, drawn(788.0208, 0, 157.336, 30));
	expect(left).toBeCloseTo(788.0228, 4);
});

it('gives the whole-pixel box while the parent is drawn at a scale of 0', () => {
	const element = drawn(10, 20, 20.25, 20.25, 0);
	vi.spyOn(element, 'offsetLeft', 'get').mockReturnValue(3);
	vi.spyOn(element, 'offsetTop', 'get').mockReturnValue(3);
	vi.spyOn(element, 'offsetWidth', 'get').mockReturnValue(20);
	vi.spyOn(element, 'offsetHeight', 'get').mockReturnValue(20);
	expect(boxWithin(parentAt(0), element)).toEqual({ left: 3, top: 3, width: 20, height: 20 });
});

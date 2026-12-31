/**
 * Tests of `Shelf`: its buttons are there only while cards are out of view, the one with nowhere to
 * go is off, and each moves the row by the cards in view, a cut one coming whole, in the reading
 * direction, at once under reduced motion (the layout stubbed: jsdom has none).
 * @module
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { fireEvent, render } from '@testing-library/svelte';
import Shelf from './Shelf.svelte';

const labels = { previous: 'Previous games', next: 'Next games' };
const children = createRawSnippet(() => ({
	render: () => '<li><a href="#top">Skyline Parkour</a></li>'
}));

/** Seven cards, each 120 px wide and 10 px after the one before: 900 px. */
const cardCount = 7;
const cardWidth = 120;
const cardStep = 130;

/** Makes the row 300 px wide, its cards `contentWidth` wide in all, scrolled to `position`. */
function layOut(contentWidth: number, position = 0) {
	vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(contentWidth);
	vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
	vi.spyOn(HTMLElement.prototype, 'scrollLeft', 'get').mockReturnValue(position);
	vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
		if (this.tagName !== 'LI') return new DOMRect(0, 0, 300, 100);
		const index = [...(this.parentElement?.children ?? [])].indexOf(this);
		const start = index * cardStep - Math.abs(position);
		const isRightToLeft = document.documentElement.style.direction === 'rtl';
		return new DOMRect(isRightToLeft ? 300 - start - cardWidth : start, 0, cardWidth, 100);
	});
	vi.stubGlobal(
		'ResizeObserver',
		class {
			constructor(private readonly report: () => void) {}
			observe() {
				this.report();
			}
			unobserve() {}
			disconnect() {}
		}
	);
}

/** Renders a shelf of `cardCount` cards. */
function renderCards() {
	const rendered = render(Shelf, { labels, children });
	const list = rendered.getByRole('list');
	for (let count = 1; count < cardCount; count++) list.append(document.createElement('li'));
	return rendered;
}

/** Records how the row is asked to scroll. */
function followScrolls() {
	const scrollBy = vi.fn();
	Object.assign(HTMLElement.prototype, { scrollBy });
	return scrollBy;
}

afterEach(() => {
	Reflect.deleteProperty(HTMLElement.prototype, 'scrollBy');
	document.documentElement.style.direction = '';
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe('Shelf', () => {
	it('has no buttons while every card is in view', async () => {
		layOut(300);
		const { findByRole, queryByRole } = render(Shelf, { labels, children });
		expect(await findByRole('link', { name: 'Skyline Parkour' })).toBeTruthy();
		expect(queryByRole('button')).toBeNull();
	});

	it('moves on to the first card that is cut, its previous button off', async () => {
		layOut(900);
		const scrollBy = followScrolls();
		const { findByRole } = renderCards();
		const previous = await findByRole('button', { name: 'Previous games' });
		const next = await findByRole('button', { name: 'Next games' });
		expect(previous.getAttribute('aria-disabled')).toBe('true');
		expect(next.hasAttribute('aria-disabled')).toBe(false);
		await fireEvent.click(previous);
		expect(scrollBy).not.toHaveBeenCalled();
		await fireEvent.click(next);
		expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ left: 260, behavior: 'smooth' });
	});

	it('moves back from the end, its next button off', async () => {
		layOut(900, 600);
		const scrollBy = followScrolls();
		const { findByRole } = renderCards();
		const next = await findByRole('button', { name: 'Next games' });
		expect(next.getAttribute('aria-disabled')).toBe('true');
		await fireEvent.click(await findByRole('button', { name: 'Previous games' }));
		// The fifth card, 80 px of it hidden, comes whole at the row's end with the fourth before it.
		expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ left: -210, behavior: 'smooth' });
	});

	it('moves to the left in a right-to-left page', async () => {
		layOut(900, -200);
		document.documentElement.style.direction = 'rtl';
		const scrollBy = followScrolls();
		const { findByRole } = renderCards();
		await fireEvent.click(await findByRole('button', { name: 'Next games' }));
		expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ left: -190, behavior: 'smooth' });
	});

	it('moves at once under reduced motion', async () => {
		layOut(900);
		vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }));
		const scrollBy = followScrolls();
		const { findByRole } = renderCards();
		await fireEvent.click(await findByRole('button', { name: 'Next games' }));
		expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ left: 260, behavior: 'instant' });
	});
});

/**
 * Browser tests of `Carousel`, on its docs page: the arrows are centred on the slides (not on the
 * slides and the dots), each dot is a 24 px target around its small visible dot, the keyboard draws
 * the control focus ring, whole, around an arrow and a dot, and under reduced motion the arrows,
 * the dots and the dots' keys change the slide at once; an arrow reaching the last slide keeps the
 * focus, off.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import { boxOf, focusRingOf, openDocsPage, styleOf } from '../../../test/browser.js';

/** The carousel of the docs page's "Arrows and dots" example. */
const carouselOf = (page: Page) => page.locator('[data-slot=carousel][aria-label="Top games"]');

test('the arrows are centred on the slides', async ({ page }) => {
	await openDocsPage(page, 'carousel');
	const carousel = carouselOf(page);
	const slide = await boxOf(carousel.locator('[data-slot=carousel-item]').first());
	for (const slot of ['carousel-previous', 'carousel-next']) {
		const arrow = await boxOf(carousel.locator(`[data-slot=${slot}]`));
		expect(arrow.y + arrow.height / 2, slot).toBeCloseTo(slide.y + slide.height / 2, 0);
	}
});

test('each dot is a 24 px target around a 6 px dot, 16 px wide for the current one', async ({
	page
}) => {
	await openDocsPage(page, 'carousel');
	const dots = carouselOf(page).locator('[data-slot=carousel-indicator]');
	await expect(dots).toHaveCount(3);
	for (let index = 0; index < 3; index++) {
		const dot = dots.nth(index);
		const box = await boxOf(dot);
		expect(box.width, `dot ${index}`).toBe(24);
		expect(box.height, `dot ${index}`).toBe(24);
		const drawn = await dot.evaluate((element) => {
			const style = getComputedStyle(element, '::before');
			return [style.width, style.height];
		});
		expect(drawn, `dot ${index}`).toEqual([index === 0 ? '16px' : '6px', '6px']);
	}
	// Side by side: their centres 24 px apart, the spacing WCAG 2.5.8 asks of small targets.
	const first = await boxOf(dots.nth(0));
	const second = await boxOf(dots.nth(1));
	expect(second.x - first.x).toBe(24);
});

test('under reduced motion, the arrows, dots and keys change the slide at once', async ({
	page
}) => {
	await openDocsPage(page, 'carousel');
	const carousel = carouselOf(page);
	const group = carousel.locator('[data-slot=carousel-item-group]');
	const width = (await boxOf(group)).width;
	// One frame after the input: a smooth scroll would be on its way, an instant one is done.
	const scrolledAfterAFrame = () =>
		group.evaluate(
			(element) =>
				new Promise<number>((resolve) => requestAnimationFrame(() => resolve(element.scrollLeft)))
		);

	await carousel.locator('[data-slot=carousel-next]').click();
	expect(await scrolledAfterAFrame()).toBeCloseTo(width, 0);

	const dots = carousel.locator('[data-slot=carousel-indicator]');
	await dots.nth(2).click();
	expect(await scrolledAfterAFrame()).toBeCloseTo(2 * width, 0);

	await page.keyboard.press('Home');
	expect(await scrolledAfterAFrame()).toBeCloseTo(0, 0);
	await expect(dots.nth(0)).toBeFocused();
	await page.keyboard.press('ArrowRight');
	expect(await scrolledAfterAFrame()).toBeCloseTo(width, 0);
	await expect(dots.nth(1)).toBeFocused();
	await page.keyboard.press('End');
	expect(await scrolledAfterAFrame()).toBeCloseTo(2 * width, 0);
	await expect(dots.nth(2)).toBeFocused();
	expect(await styleOf(dots.nth(2), 'width')).toBe('24px');
});

test('the keyboard draws the control ring, whole, around an arrow and a dot', async ({ page }) => {
	await openDocsPage(page, 'carousel');
	const carousel = carouselOf(page);
	const carouselBox = await boxOf(carousel);
	for (const slot of ['carousel-next', 'carousel-indicator']) {
		const control = carousel.locator(`[data-slot=${slot}]`).first();
		await control.focus();
		await expect.poll(() => focusRingOf(control), slot).toBe('control');
		// The ring reaches 4 px outside the control: inside the carousel, which clips.
		const box = await boxOf(control);
		expect(box.y + box.height + 4, slot).toBeLessThanOrEqual(carouselBox.y + carouselBox.height);
		expect(box.y - 4, slot).toBeGreaterThanOrEqual(carouselBox.y);
	}
});

test('an arrow reaching the last slide keeps the focus, off', async ({ page }) => {
	await openDocsPage(page, 'carousel');
	const carousel = carouselOf(page);
	const next = carousel.locator('[data-slot=carousel-next]');
	await expect(next).not.toHaveAttribute('aria-disabled');
	await next.focus();
	// Three slides: two presses reach the last, a third finds the arrow off.
	for (let press = 0; press < 3; press++) await page.keyboard.press('Enter');
	await expect(carousel.locator('[data-slot=carousel-indicator]').nth(2)).toHaveAttribute(
		'data-current'
	);
	await expect(next).toBeFocused();
	await expect(next).toHaveAttribute('aria-disabled', 'true');
	expect(await styleOf(next, 'opacity')).toBe('0.5');
});

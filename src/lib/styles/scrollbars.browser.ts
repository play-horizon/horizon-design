/**
 * Browser tests of the browser's own scrollbars in the theme's colours (`base.css`), read from what
 * Chromium paints down the docs page's: the thumb is `faint`, the track lets the page through, and
 * an island of the other theme takes that theme's thumb.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import {
	boxOf,
	openDocsPage,
	pixelAt,
	styleOf,
	tokenRgb,
	type Rgb,
	type Theme
} from '../../test/browser.js';

// Playwright hides the scrollbars of a headless browser.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

/** The colours painted down the middle of the docs page's scrollbar, every 24 px. */
async function scrollbarPixels(page: Page): Promise<Rgb[]> {
	const main = page.locator('main#main-content');
	const box = await boxOf(main);
	const width = await main.evaluate((element: HTMLElement) => {
		return element.offsetWidth - element.clientWidth;
	});
	expect(width).toBeGreaterThan(0);
	const pixels: Rgb[] = [];
	for (let y = box.y + 28; y < box.y + box.height; y += 24) {
		pixels.push(await pixelAt(page, box.x + box.width - width / 2, y));
	}
	return pixels;
}

for (const theme of ['dark', 'light'] satisfies Theme[]) {
	test(`the scrollbars take the ${theme} theme's colours`, async ({ page }) => {
		await openDocsPage(page, 'button', theme);
		const pixels = await scrollbarPixels(page);
		expect(pixels).toContainEqual(await tokenRgb(page, '--faint'));
		expect(pixels).toContainEqual(await tokenRgb(page, '--background'));
	});
}

test("an island of the other theme takes that theme's thumb", async ({ page }) => {
	await openDocsPage(page, 'button', 'dark');
	const main = page.locator('main#main-content');
	const dark = await styleOf(main, 'scrollbar-color');
	await main.evaluate((element) => element.setAttribute('data-theme', 'light'));
	expect(await styleOf(main, 'scrollbar-color')).not.toBe(dark);
});

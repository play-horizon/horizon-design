/**
 * Browser tests of the browser's own scrollbars in the theme's colours (`base.css`), read from what
 * Chromium paints down the docs page's: the thumb is `faint`, the track lets the page through, they
 * are 10 px wide with no arrow at their ends, and an island of the other theme takes that theme's
 * thumb.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import {
	boxOf,
	openDocsPage,
	pixelAt,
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

test('the scrollbars are thin and have no arrows', async ({ page }) => {
	await openDocsPage(page, 'button');
	const main = page.locator('main#main-content');
	const box = await boxOf(main);
	const width = await main.evaluate((element: HTMLElement) => {
		return element.offsetWidth - element.clientWidth;
	});
	expect(width).toBe(10);
	// At the top, the thumb starts 2 px under the scrollbar's end, where an arrow would be.
	const thumb = await pixelAt(page, box.x + box.width - 5, box.y + 6);
	expect(thumb).toEqual(await tokenRgb(page, '--faint'));
	// At the other end, the track is bare.
	const track = await pixelAt(page, box.x + box.width - 5, box.y + box.height - 6);
	expect(track).toEqual(await tokenRgb(page, '--background'));
});

test("an island of the other theme takes that theme's thumb", async ({ page }) => {
	await openDocsPage(page, 'button', 'dark');
	const main = page.locator('main#main-content');
	const box = await boxOf(main);
	const thumb = () => pixelAt(page, box.x + box.width - 5, box.y + 6);
	const dark = await tokenRgb(page, '--faint');
	expect(await thumb()).toEqual(dark);
	await main.evaluate((element) => element.setAttribute('data-theme', 'light'));
	await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
	const light = await tokenRgb(page, '--faint');
	await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
	expect(light).not.toEqual(dark);
	expect(await thumb()).toEqual(light);
});

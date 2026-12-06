/**
 * Browser tests of `GameHero`, on its docs page: at a phone's width (390 px) a long name wraps on
 * two lines of the smaller heading size, inside the banner, next to the smaller icon.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, openDocsPage, styleOf } from '../../../test/browser.js';

test("at a phone's width a long name wraps on two lines", async ({ page }) => {
	await openDocsPage(page, 'game-hero');
	const frame = page.getByTestId('phone-width');
	const heading = frame.getByRole('heading', { level: 1 });
	// text-2xl: 1.3125rem of 16 px, 1.25 line height: 26.25 px a line.
	expect(await styleOf(heading, 'font-size')).toBe('21px');
	const box = await boxOf(heading);
	expect(box.height).toBeCloseTo(2 * 26.25, 0);
	expect(await heading.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
		true
	);
	const frameBox = await boxOf(frame);
	// px-4: 16 px from the banner's right edge at the latest.
	expect(box.x + box.width).toBeLessThanOrEqual(frameBox.x + frameBox.width - 16);
	const icon = await boxOf(frame.locator('header img').nth(1));
	expect(icon.width).toBe(56);
});

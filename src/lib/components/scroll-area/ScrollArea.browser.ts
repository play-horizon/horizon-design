/**
 * Browser tests of `ScrollArea`, on its docs page: content wider than the region shows a
 * horizontal scrollbar kept 8 px from the region's sides, and no vertical one, the keyboard
 * reaches the region and scrolls it sideways, drawing its focus ring 2 px inside it, and visually
 * hidden content scrolls with it.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { expectHoldsHiddenContent } from '../../../test/scrolling.js';

test('wide content shows a horizontal scrollbar, 8 px from the sides', async ({ page }) => {
	await openDocsPage(page, 'scroll-area');
	const region = cardTitled(page, 'Wide content').locator('[data-slot=scroll-area]');
	const horizontal = region.locator('[data-part=scrollbar][data-orientation=horizontal]');
	const vertical = region.locator('[data-part=scrollbar][data-orientation=vertical]');
	await expect(horizontal).toBeVisible();
	await expect(vertical).toBeHidden();
	const box = await boxOf(region);
	const thumb = await boxOf(horizontal.locator('[data-part=thumb]'));
	// 1 px of border, then the scrollbar's 8 px of padding.
	expect(thumb.x - box.x).toBe(9);
	expect(thumb.width).toBeGreaterThan(0);
	expect(thumb.width).toBeLessThan(box.width - 18);
});

test('the keyboard reaches wide content and scrolls it sideways', async ({ page }) => {
	await openDocsPage(page, 'scroll-area');
	const viewport = page.getByRole('region', { name: 'Log' });
	await expect(viewport).toHaveAttribute('tabindex', '0');
	await cardTitled(page, 'Wide content').locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	await expect(viewport).toBeFocused();
	expect(await styleOf(viewport, 'box-shadow')).toContain('0px 0px 0px 2px inset');
	await page.keyboard.press('ArrowRight');
	await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
});

test('hidden content scrolls with the region', async ({ page }) => {
	await openDocsPage(page, 'scroll-area');
	await expectHoldsHiddenContent(page.locator('[data-slot=scroll-area-viewport]').first());
});

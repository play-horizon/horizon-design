/**
 * Browser tests of `AssetCard`, on its docs page: a long kind truncates, the meta line next to it
 * keeps its whole width, and the keyboard focus draws the control ring around the card.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, focusRingOf, openDocsPage } from '../../../test/browser.js';

test('a long kind truncates, the meta keeps its width', async ({ page }) => {
	await openDocsPage(page, 'asset-card');
	const card = page.getByTestId('long-kind').locator('[data-slot=asset-card]');
	const kind = card.locator('[data-slot=asset-card-kind]');
	const meta = card.locator('[data-slot=asset-card-meta]');
	expect(await kind.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
	expect(await meta.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
	await expect(meta).toHaveText('1,204');
	const cardBox = await boxOf(card);
	const metaBox = await boxOf(meta);
	expect(metaBox.width).toBeGreaterThan(0);
	expect(metaBox.x + metaBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width);
});

test('the keyboard focus draws the control ring around the card', async ({ page }) => {
	await openDocsPage(page, 'asset-card');
	const card = page.locator('[data-slot=asset-card][data-interactive]').first();
	const name = card.locator('a, button').first();
	await name.click();
	expect(await focusRingOf(name, '::after')).toBeNull();
	await name.focus();
	await page.keyboard.press('Tab');
	await page.keyboard.press('Shift+Tab');
	await expect(name).toBeFocused();
	await expect.poll(() => focusRingOf(name, '::after')).toBe('control');
	// Around the border: the stretched ::after is 1 px outside the card's padding box.
	const after = await name.evaluate((element) => {
		const style = getComputedStyle(element, '::after');
		return { top: style.top, left: style.left };
	});
	expect(after).toEqual({ top: '-1px', left: '-1px' });
});

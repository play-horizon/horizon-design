/**
 * Browser tests of `LinkOverlay`, on its docs page: focused from the keyboard, the overlay link
 * draws no ring of its own, and its `LinkBox` draws a 2 px ring 2 px outside the card; a click
 * draws none.
 * @module
 */
import { expect, test } from '@playwright/test';
import { cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test("the keyboard focus ring is drawn on the card, not the link's text", async ({ page }) => {
	await openDocsPage(page, 'link-overlay');
	const card = cardTitled(page, 'A whole card as a link');
	const box = card.locator('[data-slot=link-box]');
	const link = card.locator('[data-slot=link-overlay]');
	await card.locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	await expect(link).toBeFocused();
	expect(await styleOf(link, 'outline-style')).toBe('none');
	expect(await styleOf(link, 'box-shadow')).toBe('none');
	// The offset's 2 px band in the page's colour, then the 2 px ring around it: 4 px in all.
	const shadow = await styleOf(box, 'box-shadow');
	expect(shadow).toContain('0px 0px 0px 2px');
	expect(shadow).toContain('0px 0px 0px 4px');
});

test('a click on the card draws no ring', async ({ page }) => {
	await openDocsPage(page, 'link-overlay');
	const card = cardTitled(page, 'A whole card as a link');
	const box = card.locator('[data-slot=link-box]');
	const link = card.locator('[data-slot=link-overlay]');
	await link.click();
	await expect(link).toBeFocused();
	expect(await styleOf(box, 'box-shadow')).toBe('none');
});

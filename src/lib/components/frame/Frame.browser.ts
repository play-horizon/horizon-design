/**
 * Browser tests of `Frame`, on its docs page: content that fits leaves the frame out of the tab
 * order, and content that overflows makes it a named region the keyboard reaches and scrolls.
 * @module
 */
import { expect, test } from '@playwright/test';
import { cardTitled, openDocsPage } from '../../../test/browser.js';

test('a frame whose content fits is no tab stop', async ({ page }) => {
	await openDocsPage(page, 'frame');
	const card = cardTitled(page, 'With and without a title');
	// A click on the title starts the sequential focus navigation there: Tab then moves past both
	// frames of the card to what follows them.
	await card.locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	const focusedInCard = await card.evaluate((element) => element.contains(document.activeElement));
	expect(focusedInCard).toBe(false);
});

test('a frame whose content overflows is a named region the keyboard scrolls', async ({ page }) => {
	await openDocsPage(page, 'frame');
	await cardTitled(page, 'Overflowing content').locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	const region = page.getByRole('region', { name: 'state.svelte.ts' });
	await expect(region).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect.poll(() => region.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
});

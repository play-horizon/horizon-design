/**
 * Browser tests of `Scrim`, on its docs page: it has the colour and the fade of a dialog's own scrim,
 * and the two open and close together when the page says it is darkened (`pageScrim`).
 * @module
 */
import { expect, test } from '@playwright/test';
import { cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test('a scrim follows the dialog of another page, with its look', async ({ page }) => {
	await openDocsPage(page, 'scrim');
	const card = cardTitled(page, 'A window of two pages');
	const scrim = card.locator('[data-slot=scrim]');
	await expect(scrim).toHaveCount(0);
	await card.getByRole('button', { name: 'Rename' }).click();
	await expect(page.getByRole('dialog', { name: 'Rename the game' })).toBeVisible();
	await expect(scrim).toBeVisible();
	const own = page.locator('[data-scope=dialog][data-part=backdrop]');
	for (const property of ['background-color', 'animation-name', 'animation-duration'] as const) {
		expect(await styleOf(scrim, property), property).toBe(await styleOf(own, property));
	}
	await page.keyboard.press('Escape');
	await expect(scrim).toHaveCount(0);
});

/**
 * Browser tests of `AlertDialog`, on its docs page: in a narrow window, a long action label wraps
 * and both buttons stay inside the dialog, whose footer is the overlays' band.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, restingBoxOf } from '../../../test/browser.js';
import { expectFooterBand } from '../../../test/overlay.js';

test('a long action label keeps both buttons inside a narrow dialog', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await openDocsPage(page, 'alert-dialog');
	await cardTitled(page, 'Variants').getByRole('button', { name: 'Long action' }).click();
	const dialog = page.getByRole('alertdialog', { name: 'Delete the game?' });
	await expect(dialog).toBeVisible();
	const surface = await restingBoxOf(dialog);
	expect(surface.x).toBeGreaterThanOrEqual(0);
	expect(surface.x + surface.width).toBeLessThanOrEqual(390);
	for (const name of ['Cancel', 'Delete the game and every one of its saved worlds']) {
		const button = await boxOf(dialog.getByRole('button', { name }));
		expect(button.x, name).toBeGreaterThanOrEqual(surface.x);
		expect(button.x + button.width, name).toBeLessThanOrEqual(surface.x + surface.width);
	}
});

test('its buttons sit in the footer band', async ({ page }) => {
	await openDocsPage(page, 'alert-dialog');
	await cardTitled(page, 'Variants').getByRole('button', { name: 'Delete the world' }).click();
	const dialog = page.getByRole('alertdialog', { name: 'Delete the world?' });
	await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
	await expectFooterBand(page, dialog.locator('[data-slot=alert-dialog-footer]'));
});

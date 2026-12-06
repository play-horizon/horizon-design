/**
 * Browser tests of `ImageCropper`, on its docs page: keyboard focus on the frame draws a 2 px
 * primary ring just inside its border, and a click on it draws none.
 * @module
 */
import { expect, test } from '@playwright/test';
import { cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { tokenColour } from '../../../test/token.js';

test('keyboard focus rings the frame, a click does not', async ({ page }) => {
	await openDocsPage(page, 'image-cropper');
	const frame = cardTitled(page, 'Thumbnail').locator('[data-slot=image-cropper-selection]');
	await frame.click();
	await expect(frame).toBeFocused();
	expect(await styleOf(frame, 'outline-style')).toBe('none');

	await frame.blur();
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Tab');
	await expect(frame).toBeFocused();
	expect(await styleOf(frame, 'outline-style')).toBe('solid');
	// Once the outline's transition (from the initial 3 px `medium`) has ended.
	await expect.poll(() => styleOf(frame, 'outline-width')).toBe('2px');
	expect(await styleOf(frame, 'outline-offset')).toBe('-4px');
	expect(await styleOf(frame, 'outline-color')).toBe(await tokenColour(page, '--primary'));
});

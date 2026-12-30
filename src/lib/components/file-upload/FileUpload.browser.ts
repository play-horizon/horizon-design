/**
 * Browser tests of `FileUpload`, on its docs page: the label sits 6 px above the dropzone; the
 * files it holds are listed under it, 6 px apart, a rejected one with why in the danger colour,
 * each with a 26 px remove button that shows its name in a tooltip; the dropzone focused from the
 * keyboard draws the controls' focus ring, 2 px outside its box.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf, pointTo } from '../../../test/browser.js';
import { tokenColour } from '../../../test/token.js';

test('the label sits 6 px above the dropzone', async ({ page }) => {
	await openDocsPage(page, 'file-upload');
	const field = cardTitled(page, 'Label and hint').locator('[data-slot=file-upload]');
	const label = await boxOf(field.locator('[data-slot=file-upload-label]'));
	const dropzone = await boxOf(field.locator('[data-slot=file-upload-dropzone]'));
	expect(dropzone.y - (label.y + label.height)).toBeCloseTo(6, 1);
});

test('the files are listed under the dropzone, a rejected one in the danger colour', async ({
	page
}) => {
	await openDocsPage(page, 'file-upload');
	// The playground takes PNG, JPEG or WebP images, up to 3 files.
	const field = page.locator('[data-slot=file-upload]').first();
	await field.locator('input[type=file]').setInputFiles([
		{ name: 'icon.png', mimeType: 'image/png', buffer: Buffer.from('icon') },
		{ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('notes') }
	]);
	const accepted = field.locator('[data-slot=file-upload-item][data-type=accepted]');
	const rejected = field.locator('[data-slot=file-upload-item][data-type=rejected]');
	await expect(accepted).toContainText('icon.png');
	await expect(rejected).toContainText('notes.txt');

	const dropzone = await boxOf(field.locator('[data-slot=file-upload-dropzone]'));
	const first = await boxOf(accepted);
	const second = await boxOf(rejected);
	expect(first.y - (dropzone.y + dropzone.height)).toBeCloseTo(6, 1);
	expect(second.y - (first.y + first.height)).toBeCloseTo(6, 1);

	const error = rejected.locator('[data-slot=file-upload-error]');
	await expect(error).toHaveText('Not an accepted type');
	expect(await styleOf(error, 'color')).toBe(await tokenColour(page, '--danger'));

	const remove = rejected.getByRole('button', { name: 'Remove notes.txt' });
	expect((await boxOf(remove)).height).toBe(26);
	await pointTo(remove);
	await expect(page.getByRole('tooltip', { name: 'Remove notes.txt' })).toBeVisible();
});

test('the dropzone focused from the keyboard draws the ring 2 px outside its box', async ({
	page
}) => {
	await openDocsPage(page, 'file-upload');
	const card = cardTitled(page, 'Prompt only');
	await card.locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	const dropzone = card.locator('[data-slot=file-upload-dropzone]');
	await expect(dropzone).toBeFocused();
	// The offset's 2 px band in the page's colour, then the 2 px primary ring: 4 px in all.
	const shadow = await styleOf(dropzone, 'box-shadow');
	expect(shadow).toContain('0px 0px 0px 2px');
	expect(shadow).toContain(`${await tokenColour(page, '--primary-strong')} 0px 0px 0px 4px`);
});

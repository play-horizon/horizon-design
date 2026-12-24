/**
 * Browser tests of `Dialog`, on its docs page: in a narrow window the footer's buttons wrap and
 * stay inside the dialog; the footer is the overlays' band; the close button is a 26 px square on
 * the title's first line; opened with the keyboard, the dialog focuses its first field, else its
 * content, and no tooltip shows; closed under reduced motion, it goes;
 * long content scrolls in its body alone; and `DialogClose`'s icon is
 * drawn in the muted text colour at full opacity, as the description is (the token test holds that
 * colour to 4.5:1 on the surface).
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf, restingBoxOf } from '../../../test/browser.js';
import { expectCloseOnTitle, expectFooterBand } from '../../../test/overlay.js';
import { expectOnlyBodyScrolls } from '../../../test/scrolling.js';

test('a long footer wraps inside a narrow dialog', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await openDocsPage(page, 'dialog');
	await cardTitled(page, 'Long footer').getByRole('button', { name: 'Long footer' }).click();
	const dialog = page.getByRole('dialog', { name: 'Delete the game?' });
	await expect(dialog).toBeVisible();
	const surface = await restingBoxOf(dialog);
	for (const name of ['Cancel', 'Delete the game and all of its saved worlds']) {
		const button = await boxOf(dialog.getByRole('button', { name }));
		expect(button.x, name).toBeGreaterThanOrEqual(surface.x);
		expect(button.x + button.width, name).toBeLessThanOrEqual(surface.x + surface.width);
	}
});

test('the icon form of DialogClose is drawn at full opacity in the muted colour', async ({
	page
}) => {
	await openDocsPage(page, 'dialog');
	const card = cardTitled(page, 'Its own close button');
	await card.getByRole('button', { name: 'Show the controls' }).click();
	const dialog = page.getByRole('dialog', { name: 'Controls' });
	await expect(dialog).toBeVisible();
	const close = dialog.getByRole('button', { name: 'Close the controls' });
	const muted = await dialog
		.getByText('Move with WASD, jump with Space.')
		.evaluate((element) => getComputedStyle(element).color);
	expect(await styleOf(close, 'opacity')).toBe('1');
	expect(await styleOf(close, 'color')).toBe(muted);
});

test('the close button sits on the title line, over a footer band', async ({ page }) => {
	await openDocsPage(page, 'dialog');
	await cardTitled(page, 'Confirmation').getByRole('button', { name: 'Delete' }).click();
	const dialog = page.getByRole('dialog', { name: 'Delete the game?' });
	await expect(dialog).toBeVisible();
	await expectCloseOnTitle(
		dialog.getByRole('button', { name: 'Close' }),
		dialog.locator('[data-slot=dialog-title]')
	);
	await expectFooterBand(page, dialog.locator('[data-slot=dialog-footer]'));
});

test('opened with the keyboard, it focuses its first field', async ({ page }) => {
	await openDocsPage(page, 'dialog');
	await cardTitled(page, 'First focus').getByRole('button', { name: 'Rename' }).focus();
	await page.keyboard.press('Enter');
	const dialog = page.getByRole('dialog', { name: 'Rename the game' });
	await expect(dialog.getByRole('textbox', { name: 'Name' })).toBeFocused();
	await expect(page.getByRole('tooltip')).toHaveCount(0);
});

test('opened with the keyboard and holding no field, it focuses itself', async ({ page }) => {
	await openDocsPage(page, 'dialog');
	await cardTitled(page, 'Confirmation').getByRole('button', { name: 'Delete' }).focus();
	await page.keyboard.press('Enter');
	const dialog = page.getByRole('dialog', { name: 'Delete the game?' });
	await expect(dialog).toBeFocused();
	expect(await styleOf(dialog, 'outline-style')).toBe('none');
	await expect(page.getByRole('tooltip')).toHaveCount(0);
});

test('closed under reduced motion, it goes', async ({ page }) => {
	await openDocsPage(page, 'dialog');
	await cardTitled(page, 'Confirmation').getByRole('button', { name: 'Delete' }).click();
	const dialog = page.getByRole('dialog', { name: 'Delete the game?' });
	await expect(dialog).toBeVisible();
	await dialog.getByRole('button', { name: 'Cancel' }).click();
	await expect(dialog).toBeHidden();
});

test('long content scrolls in the body, the title staying in view', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 500 });
	await openDocsPage(page, 'dialog');
	await cardTitled(page, 'Long content')
		.getByRole('button', { name: 'Choose the notifications' })
		.click();
	const dialog = page.getByRole('dialog', { name: 'Notifications' });
	await expect(dialog).toBeVisible();
	await expectOnlyBodyScrolls(
		dialog,
		dialog.locator('[data-slot=dialog-body]'),
		dialog.getByRole('switch', { name: 'Notify me of event 40' })
	);
	await expect(dialog.getByText('Notifications', { exact: true })).toBeInViewport();
});

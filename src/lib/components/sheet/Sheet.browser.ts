/**
 * Browser tests of `Sheet`, on its docs page: on every side, the close button is a 26 px square
 * centred on the title's line; the footer is the overlays' band; long content scrolls in its
 * body alone; and opened with the keyboard, the
 * sheet focuses its first field.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage } from '../../../test/browser.js';
import { expectCloseOnTitle, expectFooterBand } from '../../../test/overlay.js';
import { expectOnlyBodyScrolls } from '../../../test/scrolling.js';

for (const side of ['top', 'right', 'bottom', 'left']) {
	test(`from the ${side}, the close button is centred on the title's line`, async ({ page }) => {
		await openDocsPage(page, 'sheet');
		const card = cardTitled(page, 'Sides and surfaces');
		await card.getByRole('button', { name: `Open from the ${side}` }).click();
		const sheet = page.getByRole('dialog', { name: `From the ${side}` });
		await expect(sheet).toBeVisible();
		const heading = sheet.getByRole('heading', { name: `From the ${side}` });
		const closeButton = sheet.getByRole('button', { name: 'Close' });
		await expectCloseOnTitle(closeButton, heading);
		const title = await boxOf(heading);
		const close = await boxOf(closeButton);
		expect(close.x).toBeGreaterThanOrEqual(title.x + title.width);
	});
}

test('opened with the keyboard, it focuses its first field, over a footer band', async ({
	page
}) => {
	await openDocsPage(page, 'sheet');
	await cardTitled(page, 'Sides and surfaces').getByRole('button', { name: 'First focus' }).focus();
	await page.keyboard.press('Enter');
	const sheet = page.getByRole('dialog', { name: 'Rename the world' });
	await expect(sheet.getByRole('textbox', { name: 'Name' })).toBeFocused();
	await expect(page.getByRole('tooltip')).toHaveCount(0);
	await expectFooterBand(page, sheet.locator('[data-slot=sheet-footer]'));
});

test('long content scrolls in the body, the title staying in view', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 500 });
	await openDocsPage(page, 'sheet');
	await cardTitled(page, 'Long content')
		.getByRole('button', { name: 'Choose the notifications' })
		.click();
	const sheet = page.getByRole('dialog', { name: 'Notifications' });
	await expect(sheet).toBeVisible();
	await expectOnlyBodyScrolls(
		sheet,
		sheet.locator('[data-slot=sheet-body]'),
		sheet.getByRole('switch', { name: 'Notify me of event 40' })
	);
	await expect(sheet.getByText('Notifications', { exact: true })).toBeInViewport();
});

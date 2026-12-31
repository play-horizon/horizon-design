/**
 * The Sheet docs page in Chromium. The close button lines up with the title at both
 * densities and stays clear of scrolling content, even when there is no title.
 * Also checks the footer band, initial keyboard focus, and the room left for the ring of a field
 * scrolled into view.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	openDocsPage,
	resizeWindow,
	restingBoxOf,
	styleOf,
	useTouchDensity
} from '../../../test/browser.js';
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

test('the touch close button lines up with the title and stays above the scrolling body', async ({
	page
}) => {
	await page.setViewportSize({ width: 960, height: 540 });
	await openDocsPage(page, 'sheet');
	await useTouchDensity(page, 12);
	await cardTitled(page, 'Long content')
		.getByRole('button', { name: 'Choose the notifications' })
		.click();
	const sheet = page.getByRole('dialog', { name: 'Notifications' });
	const heading = sheet.getByRole('heading');
	const close = await restingBoxOf(sheet.getByRole('button', { name: 'Close' }));
	const title = await boxOf(heading);
	const line = parseFloat(await styleOf(heading, 'line-height'));
	expect(close.height).toBeCloseTo(36, 0);
	expect(Math.abs(close.y + close.height / 2 - (title.y + line / 2))).toBeLessThanOrEqual(1);
	expect(title.x + title.width).toBeLessThanOrEqual(close.x);
	const body = sheet.locator('[data-slot=sheet-body]');
	await expectOnlyBodyScrolls(
		sheet,
		body,
		sheet.getByRole('switch', { name: 'Notify me of event 40' })
	);
	expect((await boxOf(body)).y).toBeGreaterThan(close.y + close.height);
});

test('without a heading, the close button still has room above the body', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await openDocsPage(page, 'sheet');
	await useTouchDensity(page);
	for (const name of ['title', 'description']) {
		await page.getByRole('textbox', { name, exact: true }).fill('');
	}
	await page.getByTestId('playground-example').getByRole('button').click();
	const sheet = page.getByRole('dialog', { name: 'Filters' });
	const close = await restingBoxOf(sheet.getByRole('button', { name: 'Close' }));
	const body = await boxOf(sheet.locator('[data-slot=sheet-body]'));
	expect(body.y).toBeGreaterThan(close.y + close.height);
	// The first line starts where it would with a one-line title.
	expect((await boxOf(sheet.getByRole('paragraph'))).y).toBeCloseTo(72, 0);
});

test('a field cut by the edge of the body scrolls into view with its ring', async ({ page }) => {
	await openDocsPage(page, 'sheet');
	await page.getByRole('button', { name: 'First focus' }).click();
	const sheet = page.getByRole('dialog', { name: 'Rename the world' });
	await restingBoxOf(sheet);
	const field = sheet.getByRole('textbox', { name: 'Name' });
	const footer = await boxOf(sheet.locator('[data-slot=sheet-footer]'));
	const resting = await boxOf(field);
	await field.blur();
	// The footer's top edge at the middle of the field.
	await resizeWindow(page, {
		width: 1280,
		height: Math.round(resting.y + resting.height / 2 + footer.height)
	});
	await field.focus();
	const body = await boxOf(sheet.locator('[data-slot=sheet-body]'));
	const { y, height } = await boxOf(field);
	// The field's ring is 3 px wide, around its border.
	expect(body.y + body.height - (y + height)).toBeGreaterThanOrEqual(3);
});

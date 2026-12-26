/**
 * Browser tests of `AssetCard`, on its docs page: a long kind truncates, the meta line next to it
 * keeps its whole width, a click on that line or beside the actions opens the card but on their link and buttons, and the keyboard focus draws the control ring around the card.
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

test('the meta line opens the card, but its link', async ({ page }) => {
	await openDocsPage(page, 'asset-card');
	const meta = page.getByTestId('meta-link').locator('[data-slot=asset-card-meta]');
	const opened = page.getByText('Opened 1 times.');
	await meta.scrollIntoViewIfNeeded();
	const box = await boxOf(meta);
	// Over the votes, at the line's start, then over the author.
	await page.mouse.click(box.x + 6, box.y + box.height / 2);
	await expect(opened).toBeVisible();
	const author = await boxOf(meta.getByRole('link', { name: 'Ada' }));
	await page.mouse.click(author.x + author.width / 2, author.y + author.height / 2);
	await expect(page).toHaveURL(/#top$/);
	await expect(opened).toBeVisible();
});

test('the space beside the actions opens the card, a disabled action does nothing', async ({
	page
}) => {
	await openDocsPage(page, 'asset-card');
	const actions = page.getByTestId('meta-link').locator('[data-slot=asset-card-actions]');
	await actions.scrollIntoViewIfNeeded();
	const added = await boxOf(actions.getByRole('button', { name: 'Added' }));
	const middle = added.y + added.height / 2;
	await page.mouse.click(added.x + added.width / 2, middle);
	await page.mouse.click(added.x + added.width + 20, middle);
	await expect(page.getByText('Opened 1 times.')).toBeVisible();
});

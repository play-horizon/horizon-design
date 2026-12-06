/**
 * Browser tests of `Pagination`, on its docs page: a page link and the arrows are 30 px squares
 * for a short number, and a link widens to fit a long one, so no number overflows its link or runs
 * under the next; on a phone, the page links give way to the compact text, and the row fits the
 * screen; a link focused from the keyboard draws its ring 2 px outside it; an arrow keeps the focus
 * at the end of the pages, off but still named by its tooltip.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test('a short page number and the arrows sit in 30 px squares', async ({ page }) => {
	await openDocsPage(page, 'pagination');
	const card = cardTitled(page, 'Positions');
	const first = card.locator('[data-slot=pagination-item]').first();
	await expect(first).toHaveText('1');
	for (const part of [
		first,
		card.locator('[data-slot=pagination-previous-trigger]').first(),
		card.locator('[data-slot=pagination-next-trigger]').first()
	]) {
		const box = await boxOf(part);
		expect(box.width).toBe(30);
		expect(box.height).toBe(30);
	}
	await expect(card.locator('[data-slot=pagination-compact-text]').first()).toBeHidden();
});

test('a long page number widens its link and overlaps nothing', async ({ page }) => {
	await openDocsPage(page, 'pagination');
	const card = cardTitled(page, 'Many pages');
	const items = card.locator('[data-slot=pagination-item]');
	await expect(items.last()).toHaveText('100000');
	const parts = card.locator('nav > :not([data-slot=pagination-compact-text])');
	const count = await parts.count();
	let previousEnd = -Infinity;
	for (let index = 0; index < count; index++) {
		const part = parts.nth(index);
		const box = await boxOf(part);
		expect(box.x, `part ${index} starts after the one before`).toBeGreaterThanOrEqual(previousEnd);
		previousEnd = box.x + box.width;
		const fits = await part.evaluate((element) => element.scrollWidth <= element.clientWidth);
		expect(fits, `part ${index} holds its content`).toBe(true);
	}
	expect((await boxOf(items.last())).width).toBeGreaterThan(30);
	expect((await boxOf(items.last())).height).toBe(30);
});

test('a phone shows the compact text between the arrows, within the screen', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openDocsPage(page, 'pagination');
	const pagination = cardTitled(page, 'Many pages').locator('[data-slot=pagination]');
	// 1, then 99996 to 100000 after the ellipsis.
	await expect(pagination.locator('[data-slot=pagination-item]')).toHaveCount(6);
	for (const item of await pagination.locator('[data-slot=pagination-item]').all()) {
		await expect(item).toBeHidden();
	}
	await expect(pagination.locator('[data-slot=pagination-ellipsis]').first()).toBeHidden();
	const text = pagination.locator('[data-slot=pagination-compact-text]');
	await expect(text).toHaveText('Page 99998 of 100000');
	const previous = await boxOf(pagination.locator('[data-slot=pagination-previous-trigger]'));
	const middle = await boxOf(text);
	const next = await boxOf(pagination.locator('[data-slot=pagination-next-trigger]'));
	expect(middle.x).toBeGreaterThanOrEqual(previous.x + previous.width);
	expect(next.x).toBeGreaterThanOrEqual(middle.x + middle.width);
	expect(next.x + next.width).toBeLessThanOrEqual(390);
});

test('a page link focused from the keyboard draws its ring 2 px outside it', async ({ page }) => {
	await openDocsPage(page, 'pagination');
	const card = cardTitled(page, 'Positions');
	// On the first page, Previous is off but stays a Tab stop, before the link of page 1.
	const first = card.locator('[data-slot=pagination-item]').first();
	await card.locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	await expect(card.locator('[data-slot=pagination-previous-trigger]').first()).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(first).toBeFocused();
	// The offset's 2 px band in the page's colour, then the 2 px ring around it: 4 px in all.
	const shadow = await styleOf(first, 'box-shadow');
	expect(shadow).toContain('0px 0px 0px 2px');
	expect(shadow).toContain('0px 0px 0px 4px');
});

test('an arrow keeps the focus and names itself once it reaches the end of the pages', async ({
	page
}) => {
	await openDocsPage(page, 'pagination');
	const pagination = page.getByRole('navigation', { name: 'Middle page' });
	const previous = pagination.getByRole('button', { name: 'Previous page' });
	await previous.focus();
	// From page 5, four presses reach page 1; the fifth finds the arrow off.
	for (let press = 0; press < 5; press++) await page.keyboard.press('Enter');
	await expect(pagination.locator('[aria-current=page]')).toHaveText('1');
	await expect(previous).toBeFocused();
	await expect(previous).toHaveAttribute('aria-disabled', 'true');
	// A press closes the tooltip; the keyboard reaching the arrow again shows it.
	await page.keyboard.press('Tab');
	await page.keyboard.press('Shift+Tab');
	await expect(previous).toBeFocused();
	await expect(page.getByRole('tooltip', { name: 'Previous page' })).toBeVisible();
});

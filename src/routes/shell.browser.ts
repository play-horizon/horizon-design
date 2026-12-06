/**
 * Browser tests of the docs site's shell (`+layout.svelte`): the skip link moves the focus to the
 * page, which a click doesn't focus; a phone gets the sidebar behind a menu button, and no page
 * scrolls sideways on it; the sidebar shows the current page's entry; and a search with no match
 * says so.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../test/browser.js';
import { pageOrder } from './navigation.js';

test('the skip link moves the focus to the page, which draws no ring', async ({ page }) => {
	await openDocsPage(page, 'steps');
	await page.keyboard.press('Tab');
	await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
	await page.keyboard.press('Enter');
	const main = page.locator('main#main-content');
	await expect(main).toBeFocused();
	expect(await styleOf(main, 'outline-style')).toBe('none');
	await page.keyboard.press('Tab');
	expect(await main.evaluate((element) => element.contains(document.activeElement))).toBe(true);
});

test('a click on the page leaves it unfocused, so Tab goes on from the click', async ({ page }) => {
	await openDocsPage(page, 'steps');
	await page.getByRole('link', { name: 'Skip to content' }).focus();
	await page.keyboard.press('Enter');
	const card = cardTitled(page, 'Sign-up');
	await card.locator('[data-slot=card-title]').click();
	await expect(page.locator('main#main-content')).not.toBeFocused();
	await page.keyboard.press('Tab');
	await expect(card.getByRole('tab', { name: 'Account' })).toBeFocused();
});

test('a phone gets the sidebar behind a menu button', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openDocsPage(page, 'steps');
	await expect(page.locator('[data-slot=sidebar]')).toBeHidden();
	await page.getByRole('button', { name: 'Open the menu' }).click();
	const menu = page.getByRole('dialog', { name: 'Components' });
	await expect(menu.getByRole('navigation', { name: 'Components' })).toBeVisible();
	await menu.getByRole('link', { name: 'Pagination', exact: true }).click();
	await expect(page).toHaveURL(/\/pagination$/);
	await expect(menu).toBeHidden();
});

for (const id of pageOrder) {
	test(`/${id} doesn't scroll sideways on a phone`, async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await openDocsPage(page, id);
		const main = page.locator('main#main-content');
		expect(await main.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
	});
}

test("the sidebar scrolls the current page's entry into view", async ({ page }) => {
	await openDocsPage(page, 'virtual-tree');
	const sidebar = page.getByRole('navigation', { name: 'Components' });
	const entry = sidebar.getByRole('link', { name: 'Virtual Tree' });
	await expect(entry).toHaveAttribute('aria-current', 'page');
	const list = await boxOf(sidebar.locator('[data-slot=sidebar-content]'));
	const box = await boxOf(entry);
	expect(box.y).toBeGreaterThanOrEqual(list.y);
	expect(box.y + box.height).toBeLessThanOrEqual(list.y + list.height);
});

test('a search with no match says so, and searches the foundations too', async ({ page }) => {
	await openDocsPage(page, 'steps');
	const sidebar = page.getByRole('navigation', { name: 'Components' });
	const search = page.getByRole('textbox', { name: 'Search components' });
	await search.fill('nothing like this');
	await expect(sidebar.getByRole('status')).toHaveText('No components match');
	await expect(sidebar.getByRole('link')).toHaveCount(0);
	await search.fill('tokens');
	await expect(sidebar.getByRole('status')).toHaveText('');
	await expect(sidebar.getByRole('link')).toHaveText(['Tokens and motion']);
});

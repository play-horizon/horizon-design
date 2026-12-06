/**
 * Browser tests of `BottomNavigation`, on its docs page: every item is a 48 px touch target, with
 * or without an icon, a long label stays on one line, cut with an ellipsis, the current page's
 * item is semibold as well as coloured, and an item focused from the keyboard draws its ring 2 px
 * outside it.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test('every item is 48 px high, with or without an icon', async ({ page }) => {
	await openDocsPage(page, 'bottom-navigation');
	const card = cardTitled(page, 'Variants');
	// items(3, 'Home') and items(4, 'Inbox', false).
	for (const [name, count] of [
		['Three items', 3],
		['Text only', 4]
	] as const) {
		const items = card
			.getByRole('navigation', { name, exact: true })
			.locator('[data-slot=bottom-navigation-item]');
		await expect(items).toHaveCount(count);
		for (const item of await items.all()) {
			expect((await boxOf(item)).height, name).toBe(48);
		}
	}
});

test('a long label stays on one line, cut with an ellipsis', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openDocsPage(page, 'bottom-navigation');
	const item = cardTitled(page, 'Long label').getByRole('link', {
		name: 'Notifications from friends and games'
	});
	expect((await boxOf(item)).height).toBe(48);
	const text = item.locator('span');
	expect(await styleOf(text, 'text-overflow')).toBe('ellipsis');
	expect(await text.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
});

test("the current page's item is semibold, the others medium", async ({ page }) => {
	await openDocsPage(page, 'bottom-navigation');
	const items = cardTitled(page, 'Variants')
		.getByRole('navigation', { name: 'Text only', exact: true })
		.locator('[data-slot=bottom-navigation-item]');
	const weights = await items.evaluateAll((elements) =>
		elements.map((element) => getComputedStyle(element).fontWeight)
	);
	// items(4, 'Inbox', false): Home, Search, Games and Inbox, the last the current page.
	expect(weights).toEqual(['500', '500', '500', '600']);
	await expect(items.nth(3)).toHaveAttribute('aria-current', 'page');
});

test('an item focused from the keyboard draws its ring 2 px outside it', async ({ page }) => {
	await openDocsPage(page, 'bottom-navigation');
	const card = cardTitled(page, 'Variants');
	const item = card.locator('[data-slot=bottom-navigation-item]').first();
	await card.locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	await expect(item).toBeFocused();
	// The offset's 2 px band in the page's colour, then the 2 px ring around it: 4 px in all.
	const shadow = await styleOf(item, 'box-shadow');
	expect(shadow).toContain('0px 0px 0px 2px');
	expect(shadow).toContain('0px 0px 0px 4px');
});

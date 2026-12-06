/**
 * Browser tests of `Breadcrumb`, on its docs page: a long page name is cut short with an ellipsis
 * at 12 rem, or at the trail's width, so the trail stays on one line, and a link focused from the
 * keyboard draws its ring 2 px outside it.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test('a long name is cut short at 12 rem, and the trail stays on one line', async ({ page }) => {
	await openDocsPage(page, 'breadcrumb');
	const trail = cardTitled(page, 'Long names').getByRole('navigation', {
		name: 'Long names',
		exact: true
	});
	const link = trail.locator('[data-slot=breadcrumb-link]').nth(1);
	expect((await boxOf(link)).width).toBe(192);
	for (const name of [
		link.locator('[data-slot=breadcrumb-link-label]'),
		trail.locator('[data-slot=breadcrumb-page]')
	]) {
		expect((await boxOf(name)).width).toBe(192);
		expect(await styleOf(name, 'text-overflow')).toBe('ellipsis');
	}
	const home = await boxOf(trail.locator('[data-slot=breadcrumb-link]').first());
	const current = await boxOf(trail.locator('[data-slot=breadcrumb-page]'));
	expect(current.y).toBe(home.y);
});

test('a name wider than the trail is cut short at its width', async ({ page }) => {
	await openDocsPage(page, 'breadcrumb');
	const trail = cardTitled(page, 'Long names').getByRole('navigation', {
		name: 'Long name in a narrow column'
	});
	const name = trail.locator('[data-slot=breadcrumb-page]');
	const list = await boxOf(trail.locator('[data-slot=breadcrumb-list]'));
	const current = await boxOf(name);
	expect(current.x + current.width).toBeLessThanOrEqual(list.x + list.width);
	expect(await name.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
});

test('a link focused from the keyboard draws its ring 2 px outside it', async ({ page }) => {
	await openDocsPage(page, 'breadcrumb');
	const card = cardTitled(page, 'Long names');
	const link = card.locator('[data-slot=breadcrumb-link]').first();
	await card.locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	await expect(link).toBeFocused();
	// The offset's 2 px band in the page's colour, then the 2 px ring around it: 4 px in all.
	const shadow = await styleOf(link, 'box-shadow');
	expect(shadow).toContain('0px 0px 0px 2px');
	expect(shadow).toContain('0px 0px 0px 4px');
});

/**
 * Browser tests of `VirtualList`, on its docs page: a list focused from the keyboard draws its
 * focus ring 2 px inside it, and a click draws none.
 * @module
 */
import { expect, test } from '@playwright/test';
import { cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test('the keyboard focus ring is inside the list, and a click draws none', async ({ page }) => {
	await openDocsPage(page, 'virtual-list');
	const card = cardTitled(page, '10,000 rows');
	const list = card.getByRole('list', { name: 'Log' });
	await list.click();
	await expect(list).toBeFocused();
	expect(await styleOf(list, 'box-shadow')).toBe('none');
	expect(await styleOf(list, 'outline-style')).toBe('none');
	await card.locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	await expect(list).toBeFocused();
	expect(await styleOf(list, 'box-shadow')).toContain('0px 0px 0px 2px inset');
	expect(await styleOf(list, 'outline-style')).toBe('none');
});

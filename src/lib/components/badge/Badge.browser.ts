/**
 * Browser tests of `Badge`, on its docs page: a long text is cut short inside its column, the
 * badge keeping its height and its icon.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test('a long text is cut short inside its column', async ({ page }) => {
	await openDocsPage(page, 'badge');
	const column = page.getByTestId('long-text');
	const badge = column.locator('[data-slot=badge]');
	// w-40: 10rem of 16 px; md: 20 px high.
	expect((await boxOf(badge)).width).toBe(160);
	expect((await boxOf(badge)).height).toBe(20);
	const text = badge.locator('[data-slot=badge-text]');
	expect(await styleOf(text, 'text-overflow')).toBe('ellipsis');
	expect(await text.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
	// The md icon keeps its 12 px.
	expect((await boxOf(badge.locator('svg'))).width).toBe(12);
	await expect(cardTitled(page, 'With an icon').locator('[data-slot=badge] svg')).toHaveCount(3);
});

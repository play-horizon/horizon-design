/**
 * Browser tests of `DataList`, on its docs page: the values line up in one column whatever the
 * labels' length, and a long value wraps inside the list.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, openDocsPage } from '../../../test/browser.js';

test('the values line up, and a long value wraps inside the list', async ({ page }) => {
	await openDocsPage(page, 'data-list');
	const column = page.getByTestId('long-pairs');
	const list = await boxOf(column.locator('[data-slot=data-list]'));
	// max-w-xs: 20rem of 16 px.
	expect(list.width).toBe(320);
	const values = column.locator('[data-slot=data-list-value]');
	await expect(values).toHaveCount(3);
	const first = await boxOf(values.nth(0));
	for (let index = 1; index < 3; index++) {
		const value = await boxOf(values.nth(index));
		expect(value.x, `value ${index}`).toBe(first.x);
		expect(value.x + value.width, `value ${index}`).toBeLessThanOrEqual(list.x + list.width);
	}
	// The labels' column is at most half the list: the long label wraps rather than pushing the values out.
	expect(first.x - list.x).toBeLessThanOrEqual(160 + 16);
	const download = values.nth(2);
	expect(await download.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
		true
	);
});

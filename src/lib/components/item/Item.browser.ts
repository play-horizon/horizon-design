/**
 * Browser tests of `Item`, on its docs page: a long label stays inside the row, wrapped or cut
 * short, its icon kept whole, and a focused row draws the inset ring of list rows on keyboard
 * focus only.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, focusRingOf, openDocsPage } from '../../../test/browser.js';

test('a long label stays inside the row, its icon whole', async ({ page }) => {
	await openDocsPage(page, 'item');
	const rows = page.getByTestId('long-labels').locator('[data-slot=item]');
	// The long word, wrapped, and the long name, cut.
	await expect(rows).toHaveCount(2);
	for (const row of await rows.all()) {
		const box = await boxOf(row);
		// w-56: 14rem of 16 px.
		expect(box.width).toBe(224);
		const label = await boxOf(row.locator('span'));
		// px-3: the label ends 12 px inside the row at the latest.
		expect(label.x + label.width).toBeLessThanOrEqual(box.x + box.width - 12);
		expect((await boxOf(row.locator('svg'))).width).toBe(16);
	}
	// The long word wraps onto more lines than the cut label's one, so none of it runs out.
	const wrapped = rows.first().locator('span');
	expect(await wrapped.evaluate((span) => span.scrollWidth <= span.clientWidth)).toBe(true);
	expect((await boxOf(wrapped)).height).toBeGreaterThan(
		(await boxOf(rows.last().locator('span'))).height
	);
});

test('a row draws the inset ring on keyboard focus only', async ({ page }) => {
	await openDocsPage(page, 'item');
	const row = cardTitled(page, 'Interactive').locator('[data-slot=item]').first();
	await row.click();
	expect(await focusRingOf(row)).toBeNull();
	await page.keyboard.press('Tab');
	await page.keyboard.press('Shift+Tab');
	await expect(row).toBeFocused();
	await expect.poll(() => focusRingOf(row)).toBe('row');
});

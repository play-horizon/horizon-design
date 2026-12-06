/**
 * Browser tests of `Separator`, on its docs page: a vertical line stretches to the height of the
 * flex row it sits in, a row with no height of its own, and a horizontal line is 1 px high.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage } from '../../../test/browser.js';

// The row holds one line of `text-sm`: 12.5 px at a line height of 1.45, 18.125 px.
const rowHeight = 18.125;

test('a vertical line is as tall as its row of small text', async ({ page }) => {
	await openDocsPage(page, 'separator');
	const card = cardTitled(page, 'Orientations');
	const vertical = card.locator('[data-slot=separator]').nth(1);
	const box = await boxOf(vertical);
	expect(box.width).toBe(1);
	expect(box.height).toBe(rowHeight);
	expect(await boxOf(card.locator('[data-slot=separator]').nth(2))).toMatchObject({
		width: 1,
		height: rowHeight
	});
});

test('a horizontal line is 1 px high', async ({ page }) => {
	await openDocsPage(page, 'separator');
	const line = cardTitled(page, 'Orientations').locator('[data-slot=separator]').first();
	expect((await boxOf(line)).height).toBe(1);
});

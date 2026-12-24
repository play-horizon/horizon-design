/**
 * Browser tests of `Table`, on its docs page: a row of data marks the hover, the header row
 * doesn't, and visually hidden content scrolls with the table.
 * @module
 */
import { expect, test } from '@playwright/test';
import { openDocsPage, styleOf } from '../../../test/browser.js';
import { expectHoldsHiddenContent } from '../../../test/scrolling.js';

test('a body row marks the hover, the header row does not', async ({ page }) => {
	await openDocsPage(page, 'table');
	const table = page.locator('[data-slot=table]').first();
	const header = table.locator('thead tr');
	const row = table.locator('tbody tr').first();
	const transparent = 'rgba(0, 0, 0, 0)';

	await header.hover();
	expect(await styleOf(header, 'background-color')).toBe(transparent);
	await row.hover();
	expect(await styleOf(row, 'background-color')).not.toBe(transparent);
});

test('hidden content scrolls with the table', async ({ page }) => {
	await openDocsPage(page, 'table');
	await expectHoldsHiddenContent(page.locator('[data-slot=table-container]').first());
});

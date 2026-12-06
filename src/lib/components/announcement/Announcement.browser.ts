/**
 * Browser tests of `Announcement`, on its docs page: a long text stays on one line inside its
 * column, cut short with an ellipsis, its tag and arrow kept whole.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test('a long text stays on one line, cut short, inside its column', async ({ page }) => {
	await openDocsPage(page, 'announcement');
	const short = await boxOf(
		cardTitled(page, 'Content').locator('[data-slot=announcement]').first()
	);
	const column = page.getByTestId('long-text');
	const pill = column.locator('[data-slot=announcement]');
	// max-w-xs: 20rem of 16 px.
	expect((await boxOf(column)).width).toBe(320);
	expect((await boxOf(pill)).width).toBe(320);
	expect((await boxOf(pill)).height).toBe(short.height);
	const text = pill.locator('[data-slot=announcement-text]');
	expect(await styleOf(text, 'text-overflow')).toBe('ellipsis');
	expect(await text.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
	for (const part of ['start', 'end']) {
		const kept = pill.locator(`[data-slot=announcement-${part}]`);
		expect(await kept.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
	}
});

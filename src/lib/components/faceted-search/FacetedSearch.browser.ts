/**
 * Browser tests of `FacetedSearch`, on its docs page: on a phone (below 40rem of its own width),
 * the facets go above the results, which take the whole width, and the search field and the sort
 * stay inside it; with room, the facets are a 13rem column beside the results, and the search field
 * and the sort share one line; and visually hidden content scrolls with the facets.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage } from '../../../test/browser.js';
import { expectHoldsHiddenContent } from '../../../test/scrolling.js';

test('on a phone, the facets go above the results, which take the whole width', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openDocsPage(page, 'faceted-search');
	const search = cardTitled(page, 'Games by tag').locator('[data-slot=faceted-search]');
	const root = await boxOf(search);
	const facets = await boxOf(search.locator('[data-slot=faceted-search-facets]'));
	const field = await boxOf(search.locator('[data-slot=input]'));
	const sort = await boxOf(search.locator('select'));
	expect(facets.width).toBe(root.width);
	// `gap-6`: 1.5rem between the facets and the results.
	expect(field.y).toBeCloseTo(facets.y + facets.height + 24, 1);
	expect(field.x).toBe(root.x);
	expect(sort.x + sort.width).toBeLessThanOrEqual(root.x + root.width);
	const main = page.locator('main#main-content');
	expect(await main.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
});

test('with room, the facets are a column beside the results', async ({ page }) => {
	await openDocsPage(page, 'faceted-search');
	const search = cardTitled(page, 'Games by tag').locator('[data-slot=faceted-search]');
	const facets = await boxOf(search.locator('[data-slot=faceted-search-facets]'));
	const field = await boxOf(search.locator('[data-slot=input]'));
	const sort = await boxOf(search.locator('select'));
	// `13rem`, then `gap-6`: 1.5rem.
	expect(facets.width).toBe(208);
	expect(field.x).toBe(facets.x + 208 + 24);
	expect(field.y).toBe(facets.y);
	expect(sort.y).toBe(field.y);
	// `w-44`: 11rem.
	expect(sort.width).toBe(176);
	expect(sort.x).toBeGreaterThan(field.x + field.width);
});

test('hidden content scrolls with the facets', async ({ page }) => {
	await openDocsPage(page, 'faceted-search');
	await expectHoldsHiddenContent(page.locator('[data-slot=faceted-search-facets]').first());
});

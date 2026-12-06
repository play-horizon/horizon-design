/**
 * Browser tests of `Spinner`, on its docs page (opened with reduced motion): it keeps turning,
 * slowly, where every other animation stops after one short run.
 * @module
 */
import { expect, test } from '@playwright/test';
import { cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test('keeps turning under reduced motion, one turn in 2 s', async ({ page }) => {
	await openDocsPage(page, 'spinner');
	const spinners = cardTitled(page, 'Sizes').locator('[data-slot=spinner]');
	// sm, md, lg and xl.
	await expect(spinners).toHaveCount(4);
	for (const spinner of await spinners.all()) {
		expect(await styleOf(spinner, 'animation-name')).toBe('spin');
		expect(await styleOf(spinner, 'animation-duration')).toBe('2s');
		expect(await styleOf(spinner, 'animation-iteration-count')).toBe('infinite');
	}
});

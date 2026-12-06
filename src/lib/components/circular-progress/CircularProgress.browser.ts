/**
 * Browser tests of `CircularProgress`, on its docs page: every value written in a ring's centre
 * fits inside the ring's hole.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage } from '../../../test/browser.js';

test('every value written in a centre fits in its hole', async ({ page }) => {
	await openDocsPage(page, 'circular-progress');
	const rings = cardTitled(page, 'Sizes and values').locator('[data-slot=circular-progress]');
	const shown = rings.filter({ has: page.locator('[data-slot=circular-progress-value]') });
	await expect(shown).toHaveCount(4);
	for (const ring of await shown.all()) {
		const box = await boxOf(ring);
		const strokeWidth = 6;
		const value = await boxOf(ring.locator('[data-slot=circular-progress-value]'));
		expect(value.width).toBeLessThanOrEqual(box.width - 2 * strokeWidth);
	}
	// The 32 px ring with a 4 px stroke has a 24 px hole: it writes nothing.
	await expect(rings.last().locator('[data-slot=circular-progress-value]')).toHaveCount(0);
});

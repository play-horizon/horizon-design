/**
 * Browser tests of `CircularProgress`, on its docs page: every value written in a ring's centre
 * fits inside the ring's hole; a ring is as wide as its content in a flex column or a grid that would
 * stretch it, unless its classes say otherwise.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, layOutStretching, openDocsPage } from '../../../test/browser.js';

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

test('it is as wide as its ring in a flex column or a grid', async ({ page }) => {
	await openDocsPage(page, 'circular-progress');
	const column = page.getByTestId('column');
	const [natural, stretched] = [0, 1].map((nth) =>
		column.locator('[data-slot=circular-progress]').nth(nth)
	);
	for (const layout of ['column', 'grid'] as const) {
		await layOutStretching(column, layout);
		const start = (await boxOf(column)).x;
		// The 80 px ring, wider than its label, at the start of the parent; stretched, in the middle of
		// its 320 px: (320 - 80) / 2.
		expect((await boxOf(natural.locator('..'))).width, layout).toBe(80);
		expect((await boxOf(natural)).x - start, layout).toBe(0);
		expect((await boxOf(stretched.locator('..'))).width, layout).toBe(320);
		expect((await boxOf(stretched)).x - start, layout).toBe(120);
	}
});

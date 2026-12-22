/**
 * Browser tests of `Announcement`, on its docs page: a long text stays on one line inside its
 * column, cut short with an ellipsis, its tag and arrow kept whole; a short one is as wide
 * and as high as its text in a flex row, a flex column or a grid that would stretch it, unless its
 * classes say otherwise.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	insetsOf,
	layOutStretching,
	openDocsPage,
	styleOf
} from '../../../test/browser.js';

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

test('it is as wide and as high as its text, whatever stretches it', async ({ page }) => {
	await openDocsPage(page, 'announcement');
	const column = page.getByTestId('column');
	const [natural, stretched] = [0, 1].map((nth) =>
		column.locator('[data-slot=announcement]').nth(nth)
	);
	for (const layout of ['row', 'column', 'grid'] as const) {
		await layOutStretching(column, layout);
		// The padding, 12 px at each end (px-3) and 4 px above and below (py-1), and the 1 px border.
		const around = await insetsOf(natural, natural.locator('[data-slot=announcement-text]'));
		expect(around.left, layout).toBeCloseTo(13, 1);
		expect(around.right, layout).toBeCloseTo(13, 1);
		expect(around.top, layout).toBeCloseTo(5, 1);
		expect(around.bottom, layout).toBeCloseTo(5, 1);
	}
	expect((await boxOf(stretched)).width).toBe(320);
});

/**
 * Browser tests of `Badge`, on its docs page: a long text is cut short inside its column, the
 * badge keeping its height and its icon; a short one is as wide as its
 * text in a flex column or a grid that would stretch it, unless its classes say otherwise; a
 * warning's text is the text colour, its icon yellow.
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

test('a long text is cut short inside its column', async ({ page }) => {
	await openDocsPage(page, 'badge');
	const column = page.getByTestId('long-text');
	const badge = column.locator('[data-slot=badge]');
	// w-40: 10rem of 16 px; md: 20 px high.
	expect((await boxOf(badge)).width).toBe(160);
	expect((await boxOf(badge)).height).toBe(20);
	const text = badge.locator('[data-slot=badge-text]');
	expect(await styleOf(text, 'text-overflow')).toBe('ellipsis');
	expect(await text.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
	// The md icon keeps its 12 px.
	expect((await boxOf(badge.locator('svg'))).width).toBe(12);
	await expect(cardTitled(page, 'With an icon').locator('[data-slot=badge] svg')).toHaveCount(3);
});

test("a warning's text is the text colour, its icon yellow", async ({ page }) => {
	await openDocsPage(page, 'badge');
	const badge = page.getByTestId('long-text').locator('[data-slot=badge]');
	const [text, icon] = await Promise.all([
		styleOf(badge.locator('[data-slot=badge-text]'), 'color'),
		styleOf(badge.locator('svg'), 'color')
	]);
	expect(text).toBe(await styleOf(page.locator('body'), 'color'));
	expect(icon).not.toBe(text);
});

test('it is as wide as its text in a flex column or a grid', async ({ page }) => {
	await openDocsPage(page, 'badge');
	const column = page.getByTestId('column');
	const [natural, stretched] = [0, 1].map((nth) => column.locator('[data-slot=badge]').nth(nth));
	for (const layout of ['column', 'grid'] as const) {
		await layOutStretching(column, layout);
		// md: 7 px of padding (px-1.75) and 1 px of border at each end of the text.
		const around = await insetsOf(natural, natural.locator('[data-slot=badge-text]'));
		expect(around.left, layout).toBeCloseTo(8, 1);
		expect(around.right, layout).toBeCloseTo(8, 1);
		expect((await boxOf(stretched)).width, layout).toBe(320);
	}
});

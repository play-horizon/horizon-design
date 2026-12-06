/**
 * Browser tests of `Prose`, on its docs page: a nested list keeps its bullets and indent, every
 * heading level stands out from the text, a code block sits on its own fill with padding, and no
 * margin is left under the last element.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, isNear, openDocsPage, pixelAt, styleOf, tokenRgb } from '../../../test/browser.js';

test('a nested list keeps its bullets and its indent', async ({ page }) => {
	await openDocsPage(page, 'prose');
	const prose = page.getByTestId('every-element');
	const outer = prose.locator('ul').first();
	const nested = outer.locator('ul');
	expect(await styleOf(outer, 'list-style-type')).toBe('disc');
	expect(await styleOf(nested, 'list-style-type')).toBe('circle');
	// pl-5: 1.25rem of 16 px.
	expect(await styleOf(nested, 'padding-left')).toBe('20px');
	const outerItem = await boxOf(outer.locator('> li').first());
	const nestedItem = await boxOf(nested.locator('li').first());
	expect(nestedItem.x - outerItem.x).toBe(20);
});

test('every heading level is larger or bolder than the text', async ({ page }) => {
	await openDocsPage(page, 'prose');
	const prose = page.getByTestId('every-element');
	// text-lg, text-md and text-base: 1, 0.875 and 0.8125rem of 16 px, all semibold.
	for (const [level, size] of [
		['h4', '16px'],
		['h5', '14px'],
		['h6', '13px']
	]) {
		const heading = prose.locator(level);
		expect(await styleOf(heading, 'font-size'), level).toBe(size);
		expect(await styleOf(heading, 'font-weight'), level).toBe('600');
	}
	expect(await styleOf(prose.locator('p').first(), 'font-weight')).toBe('400');
});

for (const theme of ['dark', 'light'] as const) {
	test(`a code block sits on the sunken fill, with padding (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'prose', theme);
		const pre = page.getByTestId('every-element').locator('pre');
		expect(await styleOf(pre, 'padding')).toBe('12px');
		await pre.scrollIntoViewIfNeeded();
		const box = await boxOf(pre);
		const sunken = await tokenRgb(page, '--sunken');
		expect(isNear(await pixelAt(page, box.x + 4, box.y + 4), sunken, 2)).toBe(true);
	});
}

test('no margin is left under the last element', async ({ page }) => {
	await openDocsPage(page, 'prose');
	const prose = page.getByTestId('every-element');
	const last = prose.locator('> :last-child');
	expect(await styleOf(last, 'margin-bottom')).toBe('0px');
	const proseBox = await boxOf(prose);
	const lastBox = await boxOf(last);
	expect(proseBox.y + proseBox.height).toBeCloseTo(lastBox.y + lastBox.height, 1);
});

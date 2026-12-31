/**
 * Browser tests of `Checkbox`, on its docs page: an invalid box is danger, checked or not, also
 * under the pointer; an unchecked box's border turns stronger under the pointer; the label is in
 * the regular weight; an unchecked box's outline keeps 3:1 against the page; and at every size a label that wraps keeps its line height, with the box
 * centred on its first line.
 * @module
 */
import { expect, test } from '@playwright/test';
import Color from 'colorjs.io';
import { boxOf, cardTitled, openDocsPage, pixelAt, styleOf } from '../../../test/browser.js';
import { tokenColour } from '../../../test/token.js';

/** Each size's label line height, in pixels: its text size times its line height. */
const lineHeights = [
	{ size: 'sm', lineHeight: 11.5 * 1.4 },
	{ size: 'md', lineHeight: 12.5 * 1.45 },
	{ size: 'lg', lineHeight: 13 * 1.45 }
];

test('an invalid box is danger, checked or not', async ({ page }) => {
	await openDocsPage(page, 'checkbox');
	const card = cardTitled(page, 'Invalid and long labels');
	const danger = await tokenColour(page, '--danger');
	const unchecked = card.locator('[data-slot=checkbox]', {
		has: page.getByText('Invalid', { exact: true })
	});
	const checked = card.locator('[data-slot=checkbox]', {
		has: page.getByText('Invalid, checked', { exact: true })
	});
	for (const index of [0, 1, 2]) {
		const box = unchecked.nth(index).locator('[data-part=control]');
		expect(await styleOf(box, 'border-top-color')).toBe(danger);
		const checkedBox = checked.nth(index).locator('[data-part=control]');
		expect(await styleOf(checkedBox, 'border-top-color')).toBe(danger);
		expect(await styleOf(checkedBox, 'background-color')).toBe(danger);
	}
});

for (const theme of ['dark', 'light'] as const) {
	test(`an unchecked box's outline keeps 3:1 (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'checkbox', theme);
		const box = page.locator('main [data-part=control][data-state=unchecked]').first();
		await box.scrollIntoViewIfNeeded();
		const { x, y, height } = await boxOf(box);
		const at = async (left: number) => {
			const painted = await pixelAt(page, left, y + height / 2);
			return new Color('srgb', painted.map((level) => level / 255) as [number, number, number]);
		};
		const outline = await at(x + 0.5);
		expect(outline.contrast(await at(x - 4), 'WCAG21')).toBeGreaterThanOrEqual(3);
	});
}

test('a wrapping label keeps its line height, the box on its first line', async ({ page }) => {
	await openDocsPage(page, 'checkbox');
	const long = cardTitled(page, 'Invalid and long labels').locator('[data-slot=checkbox]', {
		hasText: 'I have read'
	});
	for (const [index, { size, lineHeight }] of lineHeights.entries()) {
		const label = long.nth(index).locator('[data-part=label]');
		const labelBox = await boxOf(label);
		expect(Number.parseFloat(await styleOf(label, 'line-height')), size).toBeCloseTo(lineHeight, 2);
		expect(labelBox.height, size).toBeGreaterThanOrEqual(2 * lineHeight - 0.5);
		const control = await boxOf(long.nth(index).locator('[data-part=control]'));
		expect(control.y + control.height / 2, size).toBeCloseTo(labelBox.y + lineHeight / 2, 0);
	}
});

test("an unchecked box's border turns stronger under the pointer, an invalid one stays danger", async ({
	page
}) => {
	await openDocsPage(page, 'checkbox');
	const plain = cardTitled(page, 'Alone').locator('[data-slot=checkbox]');
	await plain.hover();
	expect(await styleOf(plain.locator('[data-part=control]'), 'border-top-color')).toBe(
		await tokenColour(page, '--muted')
	);
	const invalid = cardTitled(page, 'Invalid and long labels')
		.locator('[data-slot=checkbox]', { has: page.getByText('Invalid', { exact: true }) })
		.first();
	await invalid.hover();
	expect(await styleOf(invalid.locator('[data-part=control]'), 'border-top-color')).toBe(
		await tokenColour(page, '--danger')
	);
});

test('the label is in the regular weight of an option', async ({ page }) => {
	await openDocsPage(page, 'checkbox');
	const label = cardTitled(page, 'Sizes and states').locator('[data-part=label]').first();
	expect(await styleOf(label, 'font-weight')).toBe('400');
});

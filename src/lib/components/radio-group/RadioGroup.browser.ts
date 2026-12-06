/**
 * Browser tests of `RadioGroup`, on its docs page: at every size the group's label keeps its line
 * height and sits 6 px above the options, and an option label that wraps keeps its line height,
 * with the circle centred on its first line; an unchosen circle's border turns stronger under the
 * pointer, an invalid one stays danger.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { tokenColour } from '../../../test/token.js';

/** Each size's label line height, in pixels: its text size times its line height. */
const lineHeights = [
	{ size: 'sm', lineHeight: 11.5 * 1.4 },
	{ size: 'md', lineHeight: 12.5 * 1.45 },
	{ size: 'lg', lineHeight: 13 * 1.45 }
];

test('a wrapping option label keeps its line height, the circle on its first line', async ({
	page
}) => {
	await openDocsPage(page, 'radio-group');
	const groups = cardTitled(page, 'Long labels').locator('[data-slot=radio-group]');
	for (const [index, { size, lineHeight }] of lineHeights.entries()) {
		const group = groups.nth(index);
		const label = group.locator('[data-slot=radio-group-label]');
		const labelBox = await boxOf(label);
		expect(Number.parseFloat(await styleOf(label, 'line-height')), size).toBeCloseTo(lineHeight, 2);

		const option = group.locator('[data-slot=radio-group-item]').first();
		const optionBox = await boxOf(option);
		expect(optionBox.y - (labelBox.y + labelBox.height), size).toBeCloseTo(6, 1);
		const text = await boxOf(option.locator('span').last());
		expect(text.height, size).toBeGreaterThanOrEqual(2 * lineHeight - 0.5);
		const circle = await boxOf(option.locator('[data-part=item-control]'));
		expect(circle.y + circle.height / 2, size).toBeCloseTo(text.y + lineHeight / 2, 0);
	}
});

test("an unchosen circle's border turns stronger under the pointer, an invalid one stays danger", async ({
	page
}) => {
	await openDocsPage(page, 'radio-group');
	const plain = cardTitled(page, 'Sizes').locator('[data-slot=radio-group-item]').first();
	await plain.hover();
	expect(await styleOf(plain.locator('[data-part=item-control]'), 'border-top-color')).toBe(
		await tokenColour(page, '--border-strong')
	);
	const invalid = cardTitled(page, 'States')
		.locator('[data-slot=radio-group]')
		.nth(1)
		.locator('[data-slot=radio-group-item]')
		.first();
	await invalid.hover();
	expect(await styleOf(invalid.locator('[data-part=item-control]'), 'border-top-color')).toBe(
		await tokenColour(page, '--danger')
	);
});

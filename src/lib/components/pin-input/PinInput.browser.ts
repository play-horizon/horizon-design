/**
 * Browser tests of `PinInput`, on its docs page: the label keeps its line height and sits 6 px
 * above the fields; each field is a 40 px square drawn with the field recipe, its text `text-md`;
 * a hint sits under the fields.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { expectFieldRecipe } from '../../../test/field.js';

test('the label keeps its line height and sits 6 px above the fields', async ({ page }) => {
	await openDocsPage(page, 'pin-input');
	const field = cardTitled(page, 'States').locator('[data-slot=pin-input]').first();
	const label = await boxOf(field.locator('[data-slot=pin-input-label]'));
	// `text-sm`: 12.5 px at a line height of 1.45.
	expect(label.height).toBeCloseTo(18.125, 1);
	const control = await boxOf(field.locator('[data-part=control]'));
	expect(control.y - (label.y + label.height)).toBeCloseTo(6, 1);
});

test('each field is a 40 px square drawn with the field recipe', async ({ page }) => {
	await openDocsPage(page, 'pin-input');
	const cell = cardTitled(page, 'Hint and masking').locator('[data-part=input]').first();
	const box = await boxOf(cell);
	expect(box.width).toBe(40);
	expect(box.height).toBe(40);
	// `text-md`: 0.875rem.
	expect(await styleOf(cell, 'font-size')).toBe('14px');
	await expectFieldRecipe(cell);
});

test('a hint sits under the fields', async ({ page }) => {
	await openDocsPage(page, 'pin-input');
	const field = cardTitled(page, 'Hint and masking').locator('[data-slot=pin-input]').first();
	const control = await boxOf(field.locator('[data-part=control]'));
	const hint = await boxOf(field.getByText('Enter the 5-digit code sent to your email.'));
	expect(hint.y).toBeCloseTo(control.y + control.height + 6, 1);
});

/**
 * Browser tests of `PinInput`, on its docs page: the label keeps its line height and sits 6 px
 * above the fields; each field is a 40 px square drawn with the field recipe, its text `text-md`;
 * a hint sits under the fields; a code typed before the page hydrates (into the first field, as
 * nothing moves the focus yet) is spread over the fields by hydration and reaches the bound value.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { expectFieldRecipe } from '../../../test/field.js';
import { openDocsPageBeforeHydration } from '../../../test/hydration.js';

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

test('a code typed before hydration is spread over the fields and bound', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'pin-input');
	const digit = (index: number) => page.getByRole('textbox', { name: `Digit ${index} of 6` });
	// A letter isn't taken by a numeric code.
	await digit(1).pressSequentially('12a34');
	await hydrate();
	for (const [index, character] of ['1', '2', '3', '4', '', ''].entries()) {
		await expect(digit(index + 1)).toHaveValue(character);
	}
	await expect(page.getByText('Value: 1234', { exact: true })).toBeVisible();
});

test('a field focused before hydration takes what is typed after it', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'pin-input');
	const digit = (index: number) => page.getByRole('textbox', { name: `Digit ${index} of 6` });
	await digit(1).focus();
	await hydrate();
	await page.keyboard.type('1234');
	for (const [index, character] of ['1', '2', '3', '4', '', ''].entries()) {
		await expect(digit(index + 1)).toHaveValue(character);
	}
	await expect(page.getByText('Value: 1234', { exact: true })).toBeVisible();
});

test('a code typed before hydration goes on after it', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'pin-input');
	const digit = (index: number) => page.getByRole('textbox', { name: `Digit ${index} of 6` });
	await digit(1).pressSequentially('12');
	await hydrate();
	await expect(digit(3)).toBeFocused();
	await page.keyboard.type('34');
	await expect(page.getByText('Value: 1234', { exact: true })).toBeVisible();
});

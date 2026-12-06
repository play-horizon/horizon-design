/**
 * Browser tests of `Field`, on its docs page: the label keeps its line height and sits 6 px above
 * the control, a required field shows its mark in the danger colour, and a disabled field dims its
 * label.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { tokenColour } from '../../../test/token.js';

test('the label keeps its line height and sits 6 px above the control', async ({ page }) => {
	await openDocsPage(page, 'field');
	const field = cardTitled(page, 'Help text').locator('[data-slot=field]');
	const label = await boxOf(field.locator('[data-slot=field-label]'));
	// `text-sm`: 12.5 px at a line height of 1.45.
	expect(label.height).toBeCloseTo(18.125, 1);
	const control = await boxOf(field.locator('[data-slot=input]'));
	expect(control.y - (label.y + label.height)).toBeCloseTo(6, 1);
});

test('a required field shows its mark', async ({ page }) => {
	await openDocsPage(page, 'field');
	const marks = cardTitled(page, 'Required').locator('[data-slot=field-required-indicator]');
	await expect(marks.nth(0)).toHaveText('*');
	await expect(marks.nth(1)).toHaveText('(required)');
	expect(await styleOf(marks.nth(0), 'color')).toBe(await tokenColour(page, '--danger'));
});

test('a disabled field dims its label', async ({ page }) => {
	await openDocsPage(page, 'field');
	const label = cardTitled(page, 'Disabled').locator('[data-slot=field-label]');
	expect(await styleOf(label, 'opacity')).toBe('0.5');
});

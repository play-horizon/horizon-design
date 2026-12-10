/**
 * Browser tests of `Input`, on its docs page: it is drawn with the field recipe (no shadow, a
 * stronger border under the pointer, the primary border and soft ring on focus, kept under the
 * pointer), 26, 30 and 40 px high at `sm`, `md` and `lg`, an invalid input keeps its danger
 * border under the pointer, and text typed before the page hydrates survives hydration and
 * reaches the bound value.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { expectFieldRecipe } from '../../../test/field.js';
import { openDocsPageBeforeHydration } from '../../../test/hydration.js';
import { tokenColour } from '../../../test/token.js';

test('the field recipe, at every size', async ({ page }) => {
	await openDocsPage(page, 'input');
	const fields = cardTitled(page, 'Sizes').locator('[data-slot=input]');
	for (const [index, height] of [26, 30, 40].entries()) {
		const field = fields.nth(index);
		expect((await boxOf(field)).height).toBe(height);
		await expectFieldRecipe(field, field.locator('input'));
	}
});

test('an invalid input keeps its danger border under the pointer', async ({ page }) => {
	await openDocsPage(page, 'input');
	const field = cardTitled(page, 'States').locator('[data-slot=input]').nth(2);
	await field.hover();
	expect(await styleOf(field, 'border-top-color')).toBe(await tokenColour(page, '--danger'));
});

test('text typed before hydration survives it and reaches the bound value', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'input');
	const card = cardTitled(page, 'Bound value');
	// Bound to `''` and to `undefined`.
	const fields = [
		card.getByRole('textbox', { name: 'Display name' }),
		card.getByRole('textbox', { name: 'Status' })
	];
	for (const field of fields) await field.pressSequentially('ABCD');
	await hydrate();
	for (const field of fields) await expect(field).toHaveValue('ABCD');
	await expect(card.getByText('4 characters', { exact: true })).toHaveCount(2);
});

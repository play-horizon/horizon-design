/**
 * Browser tests of `Textarea`, on its docs page: it is drawn with the field recipe (no shadow, a
 * stronger border under the pointer, the primary border and soft ring on focus), at least 80 px
 * high, and text typed before the page hydrates survives hydration and reaches the bound value.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage } from '../../../test/browser.js';
import { expectFieldRecipe } from '../../../test/field.js';
import { openDocsPageBeforeHydration } from '../../../test/hydration.js';

test('the field recipe', async ({ page }) => {
	await openDocsPage(page, 'textarea');
	const field = cardTitled(page, 'Bound value').locator('[data-slot=textarea]').first();
	// `min-h-20`: 5rem.
	expect((await boxOf(field)).height).toBeGreaterThanOrEqual(80);
	await expectFieldRecipe(field);
});

test('text typed before hydration survives it and reaches the bound value', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'textarea');
	const card = cardTitled(page, 'Bound value');
	// Bound to `''` and to `undefined`.
	const fields = [
		card.getByRole('textbox', { name: 'Bio' }),
		card.getByRole('textbox', { name: 'Note' })
	];
	for (const field of fields) await field.pressSequentially('ABCD');
	await hydrate();
	for (const field of fields) await expect(field).toHaveValue('ABCD');
	await expect(card.getByText('4 characters', { exact: true })).toHaveCount(2);
});

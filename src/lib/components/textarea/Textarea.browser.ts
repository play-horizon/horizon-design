/**
 * Browser tests of `Textarea`, on its docs page: it is drawn with the field recipe (no shadow, a
 * stronger border under the pointer, the primary border and soft ring on focus), at least 80 px
 * high.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage } from '../../../test/browser.js';
import { expectFieldRecipe } from '../../../test/field.js';

test('the field recipe', async ({ page }) => {
	await openDocsPage(page, 'textarea');
	const field = cardTitled(page, 'Bound value').locator('[data-slot=textarea]');
	// `min-h-20`: 5rem.
	expect((await boxOf(field)).height).toBeGreaterThanOrEqual(80);
	await expectFieldRecipe(field);
});

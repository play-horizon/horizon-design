/**
 * Browser tests of `NativeSelect`, on its docs page: it is drawn with the field recipe, 26, 30 and
 * 40 px high at `sm`, `md` and `lg`; a disabled select is dimmed, its chevron with it, while an
 * enabled one's chevron isn't.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { expectFieldRecipe } from '../../../test/field.js';

test('a disabled select dims its chevron too', async ({ page }) => {
	await openDocsPage(page, 'native-select');
	const card = cardTitled(page, 'Options and states');
	const disabled = page.getByLabel('Genre, disabled');
	await expect(disabled).toBeDisabled();
	expect(await styleOf(disabled, 'opacity')).toBe('0.5');
	const chevron = disabled.locator('xpath=following-sibling::*[local-name()="svg"]');
	expect(await styleOf(chevron, 'opacity')).toBe('0.5');
	const enabled = card.locator('[data-slot=native-select]').first();
	await expect(enabled).toBeEnabled();
	const enabledChevron = enabled.locator('xpath=following-sibling::*[local-name()="svg"]');
	expect(await styleOf(enabledChevron, 'opacity')).toBe('1');
});

test('the field recipe, at every size', async ({ page }) => {
	await openDocsPage(page, 'native-select');
	const selects = cardTitled(page, 'Sizes').locator('[data-slot=native-select]');
	for (const [index, height] of [26, 30, 40].entries()) {
		const select = selects.nth(index);
		expect((await boxOf(select)).height).toBe(height);
		await expectFieldRecipe(select);
	}
});

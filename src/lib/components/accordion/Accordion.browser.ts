/**
 * Browser tests of `Accordion`, on its docs page: a trigger focused from the keyboard draws its
 * ring 2 px outside its box, clear of its text, and a click draws none.
 * @module
 */
import { expect, test } from '@playwright/test';
import { cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test("the keyboard focus ring sits 2 px outside the trigger's box", async ({ page }) => {
	await openDocsPage(page, 'accordion');
	const card = cardTitled(page, 'Single');
	await card.locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	const trigger = card.locator('[data-slot=accordion-trigger]').first();
	await expect(trigger).toBeFocused();
	// The offset's 2 px band in the page's colour, then the 2 px ring around it: 4 px in all.
	const shadow = await styleOf(trigger, 'box-shadow');
	expect(shadow).toContain('0px 0px 0px 2px');
	expect(shadow).toContain('0px 0px 0px 4px');
});

test('a click on a trigger draws no ring', async ({ page }) => {
	await openDocsPage(page, 'accordion');
	const trigger = cardTitled(page, 'Single').locator('[data-slot=accordion-trigger]').first();
	await trigger.click();
	await expect(trigger).toBeFocused();
	expect(await styleOf(trigger, 'box-shadow')).toBe('none');
});

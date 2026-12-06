/**
 * Browser tests of `Collapsible`, on its docs page: a trigger focused from the keyboard draws its
 * ring 2 px outside its box, clear of its text, and a click draws none; a long trigger wraps from
 * the left with its icons whole.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test("the keyboard focus ring sits 2 px outside the trigger's box", async ({ page }) => {
	await openDocsPage(page, 'collapsible');
	const card = cardTitled(page, 'Closed');
	await card.locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	const trigger = card.locator('[data-slot=collapsible-trigger]').first();
	await expect(trigger).toBeFocused();
	// The offset's 2 px band in the page's colour, then the 2 px ring around it: 4 px in all,
	// once the shadow's transition has ended.
	await expect.poll(() => styleOf(trigger, 'box-shadow')).toContain('0px 0px 0px 2px');
	expect(await styleOf(trigger, 'box-shadow')).toContain('0px 0px 0px 4px');
});

test('a click on a trigger draws no ring', async ({ page }) => {
	await openDocsPage(page, 'collapsible');
	const trigger = cardTitled(page, 'Closed').locator('[data-slot=collapsible-trigger]').first();
	await trigger.click();
	await expect(trigger).toBeFocused();
	expect(await styleOf(trigger, 'box-shadow')).toBe('none');
});

test('a long trigger wraps from the left and keeps its icons 16 px wide', async ({ page }) => {
	await openDocsPage(page, 'collapsible');
	const trigger = cardTitled(page, 'Long trigger').locator('[data-slot=collapsible-trigger]');
	expect(await styleOf(trigger, 'text-align')).toBe('left');
	const icons = trigger.locator('svg');
	await expect(icons).toHaveCount(2);
	for (const icon of await icons.all()) {
		expect((await boxOf(icon)).width).toBe(16);
	}
	// The text wraps: more than one line of 12.5 px text at a line height of 1.45 (18.125 px).
	expect((await boxOf(trigger.locator('span'))).height).toBeGreaterThan(18.125);
});

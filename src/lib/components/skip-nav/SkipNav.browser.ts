/**
 * Browser tests of `SkipNav`, on its docs page: hidden until it has the keyboard focus, it then
 * shows with a 2 px ring 2 px outside it.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, openDocsPage, styleOf } from '../../../test/browser.js';

test('shown by the keyboard focus, with its ring 2 px outside it', async ({ page }) => {
	await openDocsPage(page, 'skip-nav');
	const playground = page.locator('[data-slot=playground]');
	const link = playground.locator('[data-slot=skip-nav]');
	// `sr-only` keeps a 1 px box until the link has the focus.
	expect((await boxOf(link)).width).toBe(1);
	// The target, focusable by script only, is next to the link: Shift+Tab goes back to the link.
	await playground.locator('#skip-nav-target').focus();
	await page.keyboard.press('Shift+Tab');
	await expect(link).toBeFocused();
	expect((await boxOf(link)).width).toBeGreaterThan(1);
	// The offset's 2 px band in the page's colour, then the 2 px ring around it: 4 px in all.
	const shadow = await styleOf(link, 'box-shadow');
	expect(shadow).toContain('0px 0px 0px 2px');
	expect(shadow).toContain('0px 0px 0px 4px');
});

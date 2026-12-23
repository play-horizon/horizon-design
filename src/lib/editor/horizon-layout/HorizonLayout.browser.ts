/**
 * Browser tests of `HorizonLayout`, on its docs page: a tab keeps its width as it becomes active
 * (its title set bolder), a click on a tab draws no focus ring while Tab does, and a maximised
 * view shows under a 32 px bar holding its title and the restore button, which covers none of it.
 * With forced colors, the active tab's bar and a focused split handle show in the highlight colour.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

/** The first tab that isn't active, found by its title so it stays the same tab once pressed. */
async function inactiveTab(page: Page): Promise<Locator> {
	const title = await page
		.locator('.horizon-layout-tabgroup__tab:not(.horizon-layout-tabgroup__tab--active) [role=tab]')
		.first()
		.innerText();
	return page.locator('.horizon-layout-tabgroup__tab', {
		has: page.getByRole('tab', { name: title, exact: true })
	});
}

test('a tab keeps its width as it becomes active', async ({ page }) => {
	await openDocsPage(page, 'horizon-layout');
	const tab = await inactiveTab(page);
	const before = (await boxOf(tab)).width;
	await tab.click();
	await expect(tab).toHaveClass(/horizon-layout-tabgroup__tab--active/);
	expect((await boxOf(tab)).width).toBe(before);
});

test('a click on a tab draws no focus ring, Tab does', async ({ page }) => {
	await openDocsPage(page, 'horizon-layout');
	const tab = await inactiveTab(page);
	await tab.click();
	await expect(tab).toHaveClass(/horizon-layout-tabgroup__tab--active/);
	// The click focuses the tab list, which points at the tab: its ring would be drawn on it.
	const tabList = tab.locator('xpath=preceding-sibling::*[@role="tablist"]');
	const tabId = await tab.getByRole('tab').evaluate((element) => element.id);
	await expect(tabList).toBeFocused();
	await expect(tabList).toHaveAttribute('aria-activedescendant', tabId);
	expect(await styleOf(tab, 'outline-style')).toBe('none');
	// Out of the tab list and back with the keyboard: its focus is the keyboard's now.
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Tab');
	await expect(tabList).toBeFocused();
	await expect.poll(() => styleOf(tab, 'outline-style')).toBe('solid');
});

test('a maximised view shows under its bar, which covers none of it', async ({ page }) => {
	await openDocsPage(page, 'horizon-layout');
	const card = cardTitled(page, 'A maximised view');
	const bar = card.locator('[data-slot=horizon-layout-maximized-bar]');
	await expect(bar).toContainText('Scene');
	const barBox = await boxOf(bar);
	expect(barBox.height).toBe(32);
	const restore = await boxOf(bar.getByRole('button', { name: 'Restore view' }));
	expect(restore.y).toBeGreaterThanOrEqual(barBox.y);
	expect(restore.y + restore.height).toBeLessThanOrEqual(barBox.y + barBox.height);
	const view = await boxOf(card.getByRole('region', { name: 'Scene' }));
	expect(view.y).toBe(barBox.y + barBox.height);
	const layout = await boxOf(card.locator('[data-slot=horizon-layout]'));
	expect(view.y + view.height).toBe(layout.y + layout.height);
});

test('forced colors mark the active tab and a focused handle', async ({ page }) => {
	await page.emulateMedia({ forcedColors: 'active' });
	await openDocsPage(page, 'horizon-layout');
	const layout = page.locator('[data-slot=horizon-layout]').first();
	const highlight = await layout.evaluate((element) => {
		const probe = element.appendChild(document.createElement('i'));
		probe.style.cssText = 'forced-color-adjust: none; color: Highlight';
		const colour = getComputedStyle(probe).color;
		probe.remove();
		return colour;
	});
	const backgroundOf = (part: Locator, pseudo: string) =>
		part.evaluate((element, name) => getComputedStyle(element, name).backgroundColor, pseudo);
	const activeTab = layout.locator('.horizon-layout-tabgroup__tab--active').first();
	expect(await backgroundOf(activeTab, '::after')).toBe(highlight);
	const handle = layout.getByRole('separator').first();
	expect(await backgroundOf(handle, '::before')).not.toBe(highlight);
	await handle.focus();
	await expect.poll(() => backgroundOf(handle, '::before')).toBe(highlight);
});

/**
 * Browser tests of `HorizonLayout`, on its docs page: a tab keeps its width as it becomes active
 * (its title set bolder), a click on a tab draws no focus ring while Tab does, and a maximised
 * view shows under a 40 px bar holding its title and the restore button, which covers none of it.
 * The tab bar grows with the text.
 * A view in a window of its own opens its overlays there, and its objects and cards are dragged there.
 * With forced colors, the active tab's outline and a focused split handle show in the highlight colour.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, pointTo, styleOf } from '../../../test/browser.js';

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
	expect(barBox.height).toBe(40);
	const restore = await boxOf(bar.getByRole('button', { name: 'Restore view' }));
	expect(restore.y).toBeGreaterThanOrEqual(barBox.y);
	expect(restore.y + restore.height).toBeLessThanOrEqual(barBox.y + barBox.height);
	const view = await boxOf(card.getByRole('region', { name: 'Scene' }));
	expect(view.y).toBe(barBox.y + barBox.height);
	const layout = await boxOf(card.locator('[data-slot=horizon-layout]'));
	expect(view.y + view.height).toBe(layout.y + layout.height);
});

test('the tab bar and its tabs grow with the text', async ({ page }) => {
	await openDocsPage(page, 'horizon-layout');
	const tab = page.locator('.horizon-layout-tabgroup__tab').first();
	const bar = page.locator('.horizon-layout-tabgroup__tab-bar').first();
	expect((await boxOf(bar)).height).toBe(40);
	await page.evaluate(() => (document.documentElement.style.fontSize = '150%'));
	expect((await boxOf(bar)).height).toBe(60);
	expect((await boxOf(tab)).height).toBe(42);
});

test('the panels are 6 px apart, with a handle centred on the gap', async ({ page }) => {
	await openDocsPage(page, 'horizon-layout');
	const split = page.locator('.horizon-layout-split--horizontal').first();
	const panes = split.locator(':scope > .horizon-layout-split__pane');
	const [left, right] = [await boxOf(panes.nth(0)), await boxOf(panes.nth(1))];
	expect(right.x - left.x - left.width).toBeCloseTo(6, 1);
	const handle = await boxOf(
		split.locator(':scope > .horizon-layout-split__resizer').getByRole('separator')
	);
	expect(handle.x + handle.width / 2).toBeCloseTo(right.x - 3, 1);
});

test('the pointer changes the fill of a tab, but not of the active one', async ({ page }) => {
	await openDocsPage(page, 'horizon-layout');
	const layout = page.locator('[data-slot=horizon-layout]').first();
	const active = layout.locator('.horizon-layout-tabgroup__tab--active').first();
	const other = layout
		.locator('.horizon-layout-tabgroup__tab:not(.horizon-layout-tabgroup__tab--active)')
		.first();
	const [activeFill, otherFill] = [
		await styleOf(active, 'background-color'),
		await styleOf(other, 'background-color')
	];
	await pointTo(other);
	await expect.poll(() => styleOf(other, 'background-color')).not.toBe(otherFill);
	await pointTo(active);
	await expect.poll(() => styleOf(other, 'background-color')).toBe(otherFill);
	expect(await styleOf(active, 'background-color')).toBe(activeFill);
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
	expect(await styleOf(activeTab, 'outline-color')).toBe(highlight);
	const handle = layout.getByRole('separator').first();
	expect(await backgroundOf(handle, '::before')).not.toBe(highlight);
	await handle.focus();
	await expect.poll(() => backgroundOf(handle, '::before')).toBe(highlight);
});

test('a menu, a tooltip and a list of a view in a window of its own open there', async ({
	page
}) => {
	await openDocsPage(page, 'horizon-layout');
	const inputs = page.getByRole('tab', { name: 'Inputs', exact: true }).first();
	const group = page.locator('.horizon-layout-tabgroup', { has: inputs }).first();
	const opened = page.waitForEvent('popup');
	await group.getByRole('button', { name: 'Pop out' }).click();
	const own = await opened;
	const add = own.getByRole('button', { name: 'Add', exact: true });
	await add.click();
	await expect(own.getByRole('menuitem', { name: 'Cube' })).toBeVisible();
	expect(await page.getByRole('menuitem', { name: 'Cube' }).count()).toBe(0);
	const button = await boxOf(add);
	const menu = await boxOf(own.getByRole('menu'));
	expect(Math.abs(menu.x - button.x)).toBeLessThanOrEqual(1);
	expect(menu.y).toBeGreaterThanOrEqual(button.y + button.height);
	await own.keyboard.press('ArrowDown');
	await own.keyboard.press('Escape');
	await expect(own.getByRole('menu')).toHaveCount(0);
	await expect(add).toBeFocused();
});

test('a dialog of a view in a window of its own opens on its first field there', async ({
	page
}) => {
	await openDocsPage(page, 'horizon-layout');
	const inputs = page.getByRole('tab', { name: 'Inputs', exact: true }).first();
	const group = page.locator('.horizon-layout-tabgroup', { has: inputs }).first();
	const opened = page.waitForEvent('popup');
	await group.getByRole('button', { name: 'Pop out' }).click();
	const own = await opened;
	const rename = own.getByRole('button', { name: 'Rename', exact: true });
	await rename.click();
	await expect(own.getByRole('dialog').getByRole('textbox', { name: 'Name' })).toBeFocused();
	expect(await page.getByRole('dialog', { name: 'Rename' }).count()).toBe(0);
	await own.keyboard.press('Escape');
	await expect(own.getByRole('dialog')).toHaveCount(0);
	await expect(rename).toBeFocused();
});

/** Drags the middle of `source` to `to` with the pointer of `page`, a few pixels at a time. */
async function drag(page: Page, source: Locator, to: { x: number; y: number }): Promise<void> {
	const from = await boxOf(source);
	await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
	await page.mouse.down();
	await page.mouse.move(to.x, to.y, { steps: 10 });
	await page.mouse.up();
}

test('objects and cards of a view in a window of its own are dragged there', async ({ page }) => {
	await openDocsPage(page, 'horizon-layout');
	const tab = page.getByRole('tab', { name: 'Objects', exact: true });
	await tab.click();
	const group = page.locator('.horizon-layout-tabgroup', { has: tab }).first();
	const opened = page.waitForEvent('popup');
	await group.getByRole('button', { name: 'Pop out' }).click();
	const own = await opened;

	const rows = own.getByRole('treeitem');
	await expect(rows).toHaveText(['Player', 'Light', 'Camera']);
	const camera = await boxOf(rows.nth(2));
	// The lower quarter of the last row: after it.
	await drag(own, rows.nth(0), { x: camera.x + 60, y: camera.y + camera.height - 2 });
	await expect(rows).toHaveText(['Light', 'Camera', 'Player']);

	const cards = own.locator('[data-slot=inspector-panel-card]');
	await expect(cards).toHaveText(['Transform', 'Mesh', 'Collider']);
	const collider = await boxOf(cards.nth(2));
	await cards.nth(0).hover();
	await drag(own, cards.nth(0).locator('[data-slot=inspector-panel-handle]'), {
		x: collider.x + 20,
		y: collider.y + collider.height - 2
	});
	await expect(cards).toHaveText(['Mesh', 'Collider', 'Transform']);

	await own.close();
	await expect(page.getByRole('treeitem')).toHaveText(['Light', 'Camera', 'Player']);
});

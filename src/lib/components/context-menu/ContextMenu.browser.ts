/**
 * Browser tests of `ContextMenu`, on its docs page: its group titles, items and disabled items are
 * drawn as `Menu`'s, the shortcuts line up at the items' end, whole beside a label that wraps, it gives the focus back to what had it before the right click (without a
 * ring after a close with the mouse, with one after Escape), and it stays inside the window; the
 * keyboard opens it from its focused area by Shift+F10 or the Menu key, at the area's top left
 * corner, and Escape gives the focus back to the area, or to the field in it the key came from.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf, restingBoxOf } from '../../../test/browser.js';

/**
 * Right-clicks the area of the card titled `title` and waits for its menu to show and rest: Ark
 * moves the focus into it, and listens for a press outside it, a frame or a timer after it shows,
 * so a key or a click sent at once could miss it.
 */
async function openIn(page: Page, title: string): Promise<Locator> {
	await cardTitled(page, title).getByText('Right-click here').click({ button: 'right' });
	const menu = page.getByRole('menu');
	await expect(menu).toBeVisible();
	await restingBoxOf(menu);
	return menu;
}

/** Whether `locator` has the focus, and whether it shows the focus ring. */
function focusOf(locator: Locator): Promise<{ focused: boolean; ring: boolean }> {
	return locator.evaluate((element) => ({
		focused: document.activeElement === element,
		ring: element.matches(':focus-visible')
	}));
}

test('group titles, items and disabled items look like the menu’s', async ({ page }) => {
	await openDocsPage(page, 'context-menu');
	const menu = await openIn(page, 'Titled groups');
	const title = menu.getByText('Edit', { exact: true });
	const item = menu.getByRole('menuitem', { name: 'Cut' });
	expect(await styleOf(title, 'font-weight')).toBe('600');
	expect(await styleOf(title, 'padding-left')).toBe('8px');
	expect(await styleOf(item, 'padding-left')).toBe('8px');
	expect((await boxOf(title)).x).toBe((await boxOf(item)).x);
	expect(await styleOf(item, 'cursor')).toBe('default');
	await page.keyboard.press('Escape');

	const disabledMenu = await openIn(page, 'Disabled items');
	const paste = disabledMenu.getByRole('menuitem', { name: 'Paste' });
	expect(await styleOf(paste, 'opacity')).toBe('0.5');
	expect(await styleOf(paste, 'pointer-events')).toBe('none');
});

test('choosing an item gives the focus back, without a ring', async ({ page }) => {
	await openDocsPage(page, 'context-menu');
	const rename = cardTitled(page, 'Focus given back').getByRole('button', { name: 'Rename' });
	await rename.click();
	const menu = await openIn(page, 'Focus given back');
	await menu.getByRole('menuitem', { name: 'Copy' }).click();
	await expect(menu).toBeHidden();
	await expect.poll(() => focusOf(rename)).toEqual({ focused: true, ring: false });
});

test('Escape gives the focus back, with the ring', async ({ page }) => {
	await openDocsPage(page, 'context-menu');
	const rename = cardTitled(page, 'Focus given back').getByRole('button', { name: 'Rename' });
	await rename.click();
	const menu = await openIn(page, 'Focus given back');
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
	await expect.poll(() => focusOf(rename)).toEqual({ focused: true, ring: true });
});

test('a long and tall menu stays inside a small window', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 600 });
	await openDocsPage(page, 'context-menu');
	const menu = await openIn(page, 'Long and many items');
	const box = await restingBoxOf(menu);
	expect(box.x).toBeGreaterThanOrEqual(0);
	expect(box.x + box.width).toBeLessThanOrEqual(390);
	expect(box.y).toBeGreaterThanOrEqual(0);
	expect(box.y + box.height).toBeLessThanOrEqual(600);
	const last = menu.getByRole('menuitem', { name: 'World 30' });
	await last.scrollIntoViewIfNeeded();
	const item = await boxOf(last);
	expect(item.y + item.height).toBeLessThanOrEqual(box.y + box.height);
});

test('the shortcuts line up at the end of their items', async ({ page }) => {
	await openDocsPage(page, 'context-menu');
	const menu = await openIn(page, 'One plain group');
	for (const [name, keys] of [
		['Rename', 'F2'],
		['Duplicate', 'Ctrl D']
	] as const) {
		const item = await boxOf(menu.getByRole('menuitem', { name }));
		const shortcut = await boxOf(menu.getByText(keys, { exact: true }));
		// The item's padding, 8 px, is all there is after it.
		expect(shortcut.x + shortcut.width).toBeCloseTo(item.x + item.width - 8, 0);
	}
});

test('a shortcut stays whole beside a label that wraps', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 600 });
	await openDocsPage(page, 'context-menu');
	const menu = await openIn(page, 'Long and many items');
	const item = await boxOf(menu.getByRole('menuitem', { name: 'Delete the game' }));
	const shortcut = menu.getByText('Ctrl Shift Delete', { exact: true });
	const box = await boxOf(shortcut);
	expect(box.x + box.width).toBeCloseTo(item.x + item.width - 8, 0);
	expect(item.height).toBeGreaterThan(2 * box.height);
	expect(await shortcut.evaluate((keys) => keys.getClientRects().length)).toBe(1);
	expect(box.height).toBeLessThan(28);
});

for (const key of ['Shift+F10', 'ContextMenu']) {
	test(`${key} opens the menu from the focused area`, async ({ page }) => {
		await openDocsPage(page, 'context-menu');
		const card = cardTitled(page, 'From the keyboard');
		const area = card.locator('[data-slot=context-menu-trigger]');
		await area.focus();
		await page.keyboard.press(key);
		const menu = page.getByRole('menu');
		await expect(menu).toBeVisible();
		// At the area's top left corner, as a right click there would open it: within Ark's few
		// pixels of offset from the point.
		const menuBox = await restingBoxOf(menu);
		const areaBox = await boxOf(area);
		for (const [menuEdge, areaEdge] of [
			[menuBox.x, areaBox.x],
			[menuBox.y, areaBox.y]
		]) {
			expect(Math.abs(menuEdge - areaEdge)).toBeLessThanOrEqual(8);
		}

		await page.keyboard.press('Escape');
		await expect(menu).toBeHidden();
		await expect.poll(() => focusOf(area)).toEqual({ focused: true, ring: true });
	});
}

test('Shift+F10 in a field inside the area gives the focus back to the field', async ({ page }) => {
	await openDocsPage(page, 'context-menu');
	const field = cardTitled(page, 'A field inside').getByRole('textbox', { name: 'Note' });
	await field.focus();
	await page.keyboard.press('Shift+F10');
	const menu = page.getByRole('menu');
	await expect(menu).toBeVisible();
	await restingBoxOf(menu);
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
	await expect(field).toBeFocused();
});

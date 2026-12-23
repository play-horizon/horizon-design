/**
 * Browser tests of `VirtualTree`: through `HierarchyView`'s docs page (whose branches can be
 * selected), on a selected branch, tinted, the disclosure caret and the docs' custom icon keep
 * 4.5:1, in both themes; on its own page, a row focused from the keyboard draws a 2 px ring inside
 * it, and a click draws none; Shift with an arrow extends the selection by one row.
 * @module
 */
import { expect, test } from '@playwright/test';
import { contrastOf, openDocsPage, styleOf, type Theme } from '../../../test/browser.js';

for (const theme of ['dark', 'light'] satisfies Theme[]) {
	test(`a selected branch's caret and icon keep 4.5:1 (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'hierarchy-view', theme);
		await page.getByText('customIcons', { exact: true }).click();
		await expect(page.getByRole('switch', { name: 'customIcons' })).toBeChecked();
		const player = page.getByRole('treeitem', { name: 'Player' });
		await player.click();
		await expect(player).toHaveAttribute('aria-selected', 'true');
		const caret = player.locator('[data-part=branch-indicator]');
		expect(await contrastOf(caret)).toBeGreaterThanOrEqual(4.5);
		expect(await contrastOf(player.locator('svg').nth(1))).toBeGreaterThanOrEqual(4.5);
	});
}

test('a row focused from the keyboard draws a 2 px ring inside it', async ({ page }) => {
	await openDocsPage(page, 'virtual-tree');
	const rows = page.locator('[data-slot=playground]').getByRole('treeitem');
	const first = rows.first();
	await first.click();
	await expect(first).toBeFocused();
	expect(await styleOf(first, 'box-shadow')).toBe('none');
	await page.keyboard.press('ArrowDown');
	const second = rows.nth(1);
	await expect(second).toBeFocused();
	expect(await styleOf(second, 'box-shadow')).toContain('0px 0px 0px 2px inset');
});

test('Shift with an arrow extends the selection by one row', async ({ page }) => {
	await openDocsPage(page, 'virtual-tree');
	const rows = page.locator('[data-slot=playground]').getByRole('treeitem');
	await rows.first().click();
	for (const last of [1, 2]) {
		await page.keyboard.press('Shift+ArrowDown');
		await expect(rows.nth(last)).toBeFocused();
		await expect(rows.nth(last)).toHaveAttribute('aria-selected', 'true');
		await expect(rows.nth(last + 1)).toHaveAttribute('aria-selected', 'false');
	}
});

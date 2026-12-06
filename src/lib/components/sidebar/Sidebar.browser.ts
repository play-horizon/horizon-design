/**
 * Browser tests of `Sidebar`, on its docs page: an entry is 34 px high with its keyboard focus
 * ring inside it, a long entry is cut short with an ellipsis and keeps its count in view, and a
 * collapsed sidebar's header keeps to its width.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test('a long entry is cut short, and its count stays inside the entry', async ({ page }) => {
	await openDocsPage(page, 'sidebar');
	const entry = cardTitled(page, 'Long entries').locator('[data-slot=sidebar-item]');
	const label = entry.locator('[data-slot=sidebar-item-label]');
	expect(await styleOf(label, 'text-overflow')).toBe('ellipsis');
	const [scrollWidth, clientWidth] = await label.evaluate((element) => [
		element.scrollWidth,
		element.clientWidth
	]);
	expect(scrollWidth).toBeGreaterThan(clientWidth);
	const entryBox = await boxOf(entry);
	const count = await boxOf(entry.getByText('128'));
	expect(count.x + count.width).toBeLessThanOrEqual(entryBox.x + entryBox.width);
	await expect(entry).toHaveAccessibleName('Notifications from every game you follow 128');
});

test("a collapsed sidebar's header shows the brand's mark alone, within the sidebar", async ({
	page
}) => {
	await openDocsPage(page, 'sidebar');
	const playground = page.locator('[data-slot=playground]');
	await playground.getByRole('switch', { name: 'collapsed', exact: true }).click({ force: true });
	const sidebar = playground.locator('[data-slot=sidebar]');
	await expect(sidebar).toHaveAttribute('data-collapsed', 'true');
	const header = sidebar.locator('[data-slot=sidebar-header]');
	await expect(header.getByText('Workspace')).toHaveCount(0);
	const sidebarBox = await boxOf(sidebar);
	const mark = await boxOf(header.locator('svg'));
	expect(mark.x + mark.width).toBeLessThanOrEqual(sidebarBox.x + sidebarBox.width);
});

test('an entry is 34 px high, its keyboard focus ring 2 px inside it', async ({ page }) => {
	await openDocsPage(page, 'sidebar');
	const card = cardTitled(page, 'Buttons');
	const entry = card.locator('[data-slot=sidebar-item]').first();
	expect((await boxOf(entry)).height).toBe(34);
	await entry.click();
	await expect(entry).toBeFocused();
	expect(await styleOf(entry, 'box-shadow')).toBe('none');
	await card.locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	await expect(entry).toBeFocused();
	expect(await styleOf(entry, 'box-shadow')).toContain('0px 0px 0px 2px inset');
});

/**
 * Browser tests of `Sidebar`, on its docs page: an entry is 34 px high with its keyboard focus
 * ring inside it, a long entry is cut short with an ellipsis and keeps its count in view, a
 * collapsed sidebar's header keeps to its width, and its one tooltip names the entry under the
 * pointer, then the next one, beside it; that tooltip closes when the page scrolls, though another
 * entry was focused by a press, and stays on an entry the keyboard focused; closing as the entry
 * it is on goes, it keeps that entry's text while it zooms out; and visually hidden content scrolls
 * with the entries.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	openDocsPage,
	resizeWindow,
	restingBoxOf,
	scrollIntoView,
	scrollPageALittle,
	styleOf
} from '../../../test/browser.js';
import { expectHoldsHiddenContent } from '../../../test/scrolling.js';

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

test("a collapsed sidebar's tooltip names the entry under the pointer, beside it", async ({
	page
}) => {
	await openDocsPage(page, 'sidebar');
	const sidebar = cardTitled(page, 'Expanded and collapsed').getByRole('complementary', {
		name: 'Collapsed sidebar'
	});
	for (const name of ['Overview', 'Analytics']) {
		const entry = sidebar.getByRole('link', { name: new RegExp(`^${name}`) });
		await entry.hover();
		const tooltip = page.getByRole('tooltip', { name });
		await expect(tooltip).toBeVisible();
		await expect(entry).toHaveAttribute('aria-describedby', (await tooltip.getAttribute('id'))!);
		// Beside the entry, on its right.
		const entryBox = await boxOf(entry);
		const tooltipBox = await restingBoxOf(tooltip);
		expect(tooltipBox.x).toBeGreaterThan(entryBox.x + entryBox.width);
		expect(tooltipBox.y + tooltipBox.height / 2).toBeCloseTo(entryBox.y + entryBox.height / 2, 0);
	}
	// The tooltip describes the entry it is on alone.
	await expect(sidebar.getByRole('link', { name: /^Overview/ })).not.toHaveAttribute(
		'aria-describedby'
	);
});

/** The collapsed sidebar of the docs page, in the middle of a window short enough to scroll. */
async function collapsedSidebar(page: Page) {
	await openDocsPage(page, 'sidebar');
	await resizeWindow(page, { width: 1280, height: 500 });
	const sidebar = cardTitled(page, 'Expanded and collapsed').getByRole('complementary', {
		name: 'Collapsed sidebar'
	});
	await scrollIntoView(sidebar);
	return (name: string) => sidebar.getByRole('link', { name: new RegExp(`^${name}`) });
}

test('the tooltip of the entry under the pointer closes when the page scrolls, another one focused by a press', async ({
	page
}) => {
	const entry = await collapsedSidebar(page);
	// A press focuses Overview; released elsewhere, it follows no link.
	await entry('Overview').hover();
	await page.mouse.down();
	await page.mouse.move(0, 0);
	await page.mouse.up();
	await expect(entry('Overview')).toBeFocused();
	await entry('Analytics').hover();
	const tooltip = page.getByRole('tooltip', { name: 'Analytics' });
	await expect(tooltip).toBeVisible();
	await scrollPageALittle(page);
	await expect(tooltip).toBeHidden();
});

test('the tooltip of the entry the keyboard focused stays when the page scrolls', async ({
	page
}) => {
	const entry = await collapsedSidebar(page);
	await entry('Overview').focus();
	await page.keyboard.press('Tab');
	await expect(entry('Analytics')).toBeFocused();
	const tooltip = page.getByRole('tooltip', { name: 'Analytics' });
	await expect(tooltip).toBeVisible();
	await scrollPageALittle(page);
	await expect(tooltip).toHaveAttribute('data-state', 'open');
});

test('the tooltip keeps the text of the entry that goes while it zooms out', async ({ page }) => {
	await openDocsPage(page, 'sidebar');
	const playground = page.locator('[data-slot=playground]');
	await playground.getByRole('switch', { name: 'collapsed', exact: true }).click({ force: true });
	const account = playground.getByRole('link', { name: /^Account/ });
	await account.hover();
	await expect(page.getByRole('tooltip', { name: 'Account' })).toBeVisible();
	// The sidebar's tooltip, by the id the entry is described by.
	const content = page.locator(`[id="${await account.getAttribute('aria-describedby')}"]`);
	// Animations frozen at their start, the zoom-out lasts; the footer goes without the pointer
	// leaving the entry.
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	const session = await page.context().newCDPSession(page);
	await session.send('Animation.enable');
	await session.send('Animation.setPlaybackRate', { playbackRate: 0 });
	await playground
		.getByRole('switch', { name: 'footer', exact: true })
		.evaluate((element) => (element as HTMLElement).click());
	await expect(account).toHaveCount(0);
	await expect(content).toHaveAttribute('data-state', 'closed');
	await expect(content).toHaveText('Account');
});

test('hidden content scrolls with the entries', async ({ page }) => {
	await openDocsPage(page, 'sidebar');
	await expectHoldsHiddenContent(page.locator('[data-slot=sidebar-content]').first());
});

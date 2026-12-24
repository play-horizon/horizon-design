/**
 * Browser tests of `ConsolePanel`, on its docs page (200 lines, in a panel 20 rem high), in both
 * themes: rows are 24 px, 48 px under the touch density; the lines' texts, in each level's colour,
 * keep 4.5:1, a chosen line's too; the list opens scrolled to its end and stays there as lines
 * arrive, but stays where it is once scrolled up; a line chosen at the bottom stays in view above
 * the line shown whole, whose longest word wraps; in a narrow panel the toolbar wraps and a line's
 * message keeps 96 px; and the keyboard focus draws the row ring inside the list.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	contrastOf,
	focusRingOf,
	openDocsPage,
	useTouchDensity,
	type Theme
} from '../../../test/browser.js';

function list(page: Page) {
	return page.getByRole('listbox', { name: 'Output' }).first();
}

/**
 * Whether the line written `message`'s row lies wholly inside the list's view, within the pixel the
 * browser rounds the view's height to.
 */
async function isInView(page: Page, message: string): Promise<boolean> {
	const view = await boxOf(list(page));
	const row = list(page).getByRole('option').filter({ hasText: message }).last();
	if ((await row.count()) === 0) return false;
	const box = await boxOf(row);
	return box.y > view.y - 1 && box.y + box.height < view.y + view.height + 1;
}

for (const theme of ['dark', 'light'] as Theme[]) {
	test(`rows are 24 px, 48 px under the touch density (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'console-panel', theme);
		const row = list(page).getByRole('option').last();
		expect((await boxOf(row)).height).toBe(24);
		await useTouchDensity(page);
		await expect
			.poll(async () => (await boxOf(list(page).getByRole('option').last())).height)
			.toBe(48);
	});

	test(`the lines keep 4.5:1, a chosen one too (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'console-panel', theme);
		const rows = list(page).getByRole('option');
		for (const row of (await rows.all()).slice(-5)) {
			for (const text of await row.locator('span:not([aria-hidden])').all()) {
				expect(await contrastOf(text)).toBeGreaterThanOrEqual(4.5);
			}
		}
		const error = rows.filter({ hasText: 'out of range' }).last();
		await error.click();
		await expect(error).toHaveAttribute('aria-selected', 'true');
		for (const text of await error.locator('span:not([aria-hidden])').all()) {
			expect(await contrastOf(text)).toBeGreaterThanOrEqual(4.5);
		}
	});
}

test('the list stays at its end as lines arrive, unless scrolled up', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	// The 200th line (index 199) is the fifth message, at 12:07:50.
	expect(await isInView(page, '12:07:50')).toBe(true);
	await page.getByRole('button', { name: 'Add a line' }).click();
	await expect.poll(() => isInView(page, '12:07:51')).toBe(true);
	await list(page).evaluate((element) => (element.scrollTop = 0));
	await page.getByRole('button', { name: 'Add a line' }).click();
	await expect(list(page).getByRole('option').first()).toContainText('12:04:31');
	expect(await isInView(page, '12:04:31')).toBe(true);
	expect(await isInView(page, '12:07:52')).toBe(false);
});

test('a line chosen at the bottom stays in view above the line shown whole', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	await list(page).getByRole('option').filter({ hasText: '12:07:50' }).click();
	await expect(page.locator('[data-slot=console-details]')).toBeVisible();
	await expect.poll(() => isInView(page, '12:07:50')).toBe(true);
});

test('a long message and a long location stay inside the panel', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	const panel = cardTitled(page, 'Long texts').locator('[data-slot=console-panel]');
	await panel.getByRole('option').first().click();
	const details = panel.locator('[data-slot=console-details]');
	await expect(details).toBeVisible();
	const [scrolled, shown] = await details.evaluate((element) => [
		element.scrollWidth,
		element.clientWidth
	]);
	expect(scrolled).toBe(shown);
	const message = panel.getByRole('option').first().locator('.flex-1');
	expect((await boxOf(message)).width).toBeGreaterThanOrEqual(96);
});

test('in a narrow panel, the levels go under the search field', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	const panel = cardTitled(page, 'Long texts').locator('[data-slot=console-panel]');
	await panel.evaluate((element) => (element.style.width = '240px'));
	const toolbar = await boxOf(panel.locator('[data-slot=console-toolbar]'));
	const search = await boxOf(panel.locator('[data-field-frame]'));
	const levels = await boxOf(panel.locator('[data-slot=console-levels]'));
	// The toolbar's width less its padding of 4 px each side.
	expect(search.width).toBe(232);
	expect(levels.y).toBeGreaterThanOrEqual(search.y + search.height);
	expect(levels.x + levels.width).toBeLessThanOrEqual(toolbar.x + toolbar.width);
	const message = panel.getByRole('option').first().locator('.flex-1');
	expect((await boxOf(message)).width).toBeGreaterThanOrEqual(96);
});

test('the keyboard focus draws the row ring inside the list', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	await page.getByRole('searchbox', { name: 'Filter' }).first().focus();
	// From the search field, past the four level toggles and the clear button.
	for (let step = 0; step < 6; step++) await page.keyboard.press('Tab');
	await expect(list(page)).toBeFocused();
	await page.keyboard.press('Home');
	await expect.poll(() => focusRingOf(list(page))).toBe('row');
	await expect(list(page).getByRole('option', { selected: true })).toContainText('12:04:31');
});

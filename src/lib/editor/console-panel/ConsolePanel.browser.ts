/**
 * Browser tests of `ConsolePanel`, on its docs page (200 lines, in a panel 20 rem high), in both
 * themes: rows are 24 px, 48 px under the touch density; the lines' texts, in each level's colour,
 * keep 4.5:1, a chosen line's too; the list opens scrolled to its end and stays there as lines
 * arrive, but stays where it is once scrolled up; and the keyboard focus draws the row ring inside
 * the list.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import {
	boxOf,
	contrastOf,
	focusRingOf,
	openDocsPage,
	useTouchDensity,
	type Theme
} from '../../../test/browser.js';

function list(page: Page) {
	return page.getByRole('listbox', { name: 'Output' }).first();
}

/** Whether the line written `message`'s row lies wholly inside the list's view. */
async function isInView(page: Page, message: string): Promise<boolean> {
	const view = await boxOf(list(page));
	const row = list(page).getByRole('option').filter({ hasText: message }).last();
	if ((await row.count()) === 0) return false;
	const box = await boxOf(row);
	return box.y >= view.y && box.y + box.height <= view.y + view.height;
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

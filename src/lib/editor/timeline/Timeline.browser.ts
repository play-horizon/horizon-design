/**
 * Browser tests of `Timeline`, on its docs page (1,000 entries in a panel 20 rem high), in both
 * themes: rows are 44 px, 48 px under the touch density; titles and details keep 4.5:1, a chosen
 * entry's too; the line runs through the dots; a press chooses an entry and shows its actions
 * under the list, itself still in view above them; and the keyboard focus draws the row ring inside
 * the list.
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
	return cardTitled(page, "A document's history").getByRole('listbox', { name: 'History' });
}

for (const theme of ['dark', 'light'] as Theme[]) {
	test(`rows are 44 px, 48 px under the touch density (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'timeline', theme);
		expect((await boxOf(list(page).getByRole('option').first())).height).toBe(44);
		await useTouchDensity(page);
		await expect
			.poll(async () => (await boxOf(list(page).getByRole('option').first())).height)
			.toBe(48);
	});

	test(`titles and details keep 4.5:1, a chosen entry's too (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'timeline', theme);
		const first = list(page).getByRole('option').first();
		const texts = first.locator('span.truncate');
		await expect(texts).toHaveCount(2);
		for (const text of await texts.all())
			expect(await contrastOf(text)).toBeGreaterThanOrEqual(4.5);
		await first.click();
		await expect(first).toHaveAttribute('aria-selected', 'true');
		for (const text of await texts.all())
			expect(await contrastOf(text)).toBeGreaterThanOrEqual(4.5);
	});
}

test('the line runs from the first dot down through the entries', async ({ page }) => {
	await openDocsPage(page, 'timeline');
	const rows = list(page).getByRole('option');
	const [first, second] = [await boxOf(rows.nth(0)), await boxOf(rows.nth(1))];
	const lines = list(page).locator('[data-slot=timeline-line]');
	const firstLine = await boxOf(lines.nth(0));
	const secondLine = await boxOf(lines.nth(1));
	// The first entry's line starts at its middle; the next one's spans its whole row.
	expect(firstLine.y).toBeCloseTo(first.y + first.height / 2, 0);
	expect(firstLine.y + firstLine.height).toBeCloseTo(first.y + first.height, 0);
	expect(secondLine.y).toBeCloseTo(second.y, 0);
	expect(secondLine.height).toBeCloseTo(second.height, 0);
});

test('a press chooses an entry, and shows its actions under the list', async ({ page }) => {
	await openDocsPage(page, 'timeline');
	await list(page).getByRole('option').nth(1).click();
	await expect(page.locator('[data-slot=timeline-status]')).toHaveText(
		'Previewing Renamed Gate to Exit gate (999)'
	);
	await page.getByRole('button', { name: 'Restore' }).click();
	await expect(page.locator('[data-slot=timeline-status]')).toHaveText(
		'Restored Renamed Gate to Exit gate (999)'
	);
});

test('an entry chosen at the bottom of the list stays in view above its actions', async ({
	page
}) => {
	await openDocsPage(page, 'timeline');
	// The panel is 320 px high and a row 44: the seventh ends at 308, where the actions' bar comes.
	const seventh = list(page).getByRole('option').nth(6);
	await seventh.click();
	await expect(page.getByRole('button', { name: 'Restore' })).toBeVisible();
	await expect
		.poll(async () => {
			const [row, view] = [await boxOf(seventh), await boxOf(list(page))];
			return row.y + row.height <= view.y + view.height;
		})
		.toBe(true);
});

test('the keyboard focus draws the row ring inside the list', async ({ page }) => {
	await openDocsPage(page, 'timeline');
	await page.getByRole('combobox', { name: 'Author' }).focus();
	await page.keyboard.press('Tab');
	await expect(list(page)).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect.poll(() => focusRingOf(list(page))).toBe('row');
	await expect(page.locator('[data-slot=timeline-status]')).toHaveText(
		'Previewing Moved Coin (1000)'
	);
});

/**
 * Browser tests of `DatePicker`, on its docs page: the field is drawn with the field recipe, 26,
 * 30 and 40 px high at `sm`, `md` and `lg`, its calendar button (22, 26 and 30 px) as far from the
 * field's end as from its top and bottom; a disabled picker dims its field and its button by half;
 * and in a short window the calendar stays inside it and scrolls down to its last week.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	openDocsPage,
	restingBoxOf,
	styleOf,
	useTouchDensity
} from '../../../test/browser.js';
import { expectFieldRecipe } from '../../../test/field.js';

/** Each size's field height, calendar button size, and the gap round the button. */
const sizes = [
	{ field: 26, button: 22, gap: 2 },
	{ field: 30, button: 26, gap: 2 },
	{ field: 40, button: 30, gap: 5 }
];

test('the field recipe at every size, the calendar button centred at its end', async ({ page }) => {
	await openDocsPage(page, 'date-picker');
	const pickers = cardTitled(page, 'Sizes').locator('[data-slot=date-picker]');
	for (const [index, size] of sizes.entries()) {
		const picker = pickers.nth(index);
		const input = picker.locator('[data-part=input]');
		const field = await boxOf(input);
		const button = await boxOf(picker.locator('[data-slot=date-picker-trigger]'));
		expect(field.height).toBe(size.field);
		expect(button.width).toBe(size.button);
		expect(button.height).toBe(size.button);
		expect(button.y - field.y).toBeCloseTo(size.gap, 1);
		expect(field.x + field.width - (button.x + button.width)).toBeCloseTo(size.gap, 1);
		await expectFieldRecipe(input);
	}
});

test('a disabled picker dims its field and its calendar button by half', async ({ page }) => {
	await openDocsPage(page, 'date-picker');
	const card = cardTitled(page, 'Disabled');
	expect(await styleOf(card.locator('[data-part=input]'), 'opacity')).toBe('0.5');
	expect(await styleOf(card.locator('[data-slot=date-picker-trigger]'), 'opacity')).toBe('0.5');
});

for (const density of ['pointer', 'touch']) {
	test(`the calendar scrolls inside a short window (${density})`, async ({ page }) => {
		await page.setViewportSize({ width: 960, height: 400 });
		await openDocsPage(page, 'date-picker');
		if (density === 'touch') await useTouchDensity(page);
		await page.locator('[data-slot=date-picker-trigger]').first().click();
		const calendar = page.locator('[data-slot=date-picker-content]:visible');
		const box = await restingBoxOf(calendar);
		expect(box.y).toBeGreaterThanOrEqual(0);
		expect(box.y + box.height).toBeLessThanOrEqual(400);
		for (const part of [
			calendar.locator('[data-slot=calendar-previous-trigger]:visible'),
			calendar.locator('[data-part=table-cell-trigger]:visible').last()
		]) {
			await part.scrollIntoViewIfNeeded();
			const { y, height } = await boxOf(part);
			expect(y).toBeGreaterThanOrEqual(box.y);
			expect(y + height).toBeLessThanOrEqual(box.y + box.height);
		}
	});
}

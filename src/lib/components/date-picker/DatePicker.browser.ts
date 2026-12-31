/**
 * Browser tests of `DatePicker`, on its docs page: the field is drawn with the field recipe, 26,
 * 30 and 40 px high at `sm`, `md` and `lg`, its calendar button (22, 26 and 30 px) as far from the
 * field's end as from its top and bottom; a disabled picker dims its field and its button by half;
 * and in a short window the calendar stays inside it, and scrolls to its last week and to the day the
 * keyboard focuses, but never under the pointer. On a phone, the calendar is no wider than the window.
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
		const calendar = page.locator('[data-slot=date-picker-content]').filter({ visible: true });
		const box = await restingBoxOf(calendar);
		expect(box.y).toBeGreaterThanOrEqual(0);
		expect(box.y + box.height).toBeLessThanOrEqual(400);
		for (const part of [
			calendar.locator('[data-slot=calendar-previous-trigger]').filter({ visible: true }),
			calendar.locator('[data-part=table-cell-trigger]').filter({ visible: true }).last()
		]) {
			await part.scrollIntoViewIfNeeded();
			const { y, height } = await boxOf(part);
			expect(y).toBeGreaterThanOrEqual(box.y);
			expect(y + height).toBeLessThanOrEqual(box.y + box.height);
		}
	});

	test(`the day the keyboard focuses stays in view in a short window (${density})`, async ({
		page
	}) => {
		// In the last of the calendar's six weeks.
		await page.clock.setFixedTime(new Date('2026-05-31T12:00:00'));
		await page.setViewportSize({ width: 960, height: 400 });
		await openDocsPage(page, 'date-picker');
		if (density === 'touch') await useTouchDensity(page);
		await page.locator('[data-slot=date-picker-trigger]').first().focus();
		await page.keyboard.press('Enter');
		const calendar = page.locator('[data-slot=date-picker-content]').filter({ visible: true });
		const box = await restingBoxOf(calendar);
		const focused = calendar.locator('[data-part=table-cell-trigger]:focus');
		const isInView = async () => {
			const { y, height } = await boxOf(focused);
			return y >= box.y && y + height <= box.y + box.height;
		};
		await expect(focused).toHaveText('31');
		await expect.poll(isInView).toBe(true);
		// Up to the first week, then down again.
		for (const [key, days] of [
			['ArrowUp', ['24', '17', '10', '3']],
			['ArrowDown', ['10', '17', '24', '31']]
		] as const) {
			for (const day of days) {
				await page.keyboard.press(key);
				await expect(focused).toHaveText(day);
				await expect.poll(isInView).toBe(true);
			}
		}
	});
}

test('opening the calendar leaves a scrolled page where it is', async ({ page }) => {
	await openDocsPage(page, 'date-picker');
	// The page itself scrolls, rather than an area of it.
	await page.addStyleTag({
		content: 'html, body { height: auto !important; overflow: visible !important; }'
	});
	await page.evaluate(() => {
		document.body.style.paddingTop = '600px';
		window.scrollTo(0, 500);
	});
	await page.locator('[data-slot=date-picker-trigger]').first().focus();
	const scrolled = await page.evaluate(() => window.scrollY);
	expect(scrolled).toBeGreaterThan(0);
	await page.keyboard.press('Enter');
	const calendar = page.locator('[data-slot=date-picker-content]').filter({ visible: true });
	await restingBoxOf(calendar);
	await expect(calendar.locator('[data-part=table-cell-trigger]:focus')).toHaveCount(1);
	expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
});

test('a day cut by the edge of the calendar is chosen by a click', async ({ page }) => {
	await page.clock.setFixedTime(new Date('2026-05-01T12:00:00'));
	await page.setViewportSize({ width: 960, height: 400 });
	await openDocsPage(page, 'date-picker');
	const picker = page.locator('[data-slot=date-picker]').first();
	await picker.locator('[data-slot=date-picker-trigger]').click();
	const calendar = page.locator('[data-slot=date-picker-content]').filter({ visible: true });
	const box = await restingBoxOf(calendar);
	const day = calendar.getByRole('button', { name: /May 20,/ });
	// The top 16 px of the day shows.
	await day.evaluate((element) => {
		const scroller = element.closest('[data-slot=date-picker-content]')!;
		scroller.scrollTop +=
			element.getBoundingClientRect().top + 16 - scroller.getBoundingClientRect().bottom;
	});
	const { x, width } = await boxOf(day);
	await page.mouse.click(x + width / 2, box.y + box.height - 4);
	await expect(picker.locator('[data-part=input]')).toHaveValue('05/20/2026');
});

test('the calendar stays still under the pointer that chooses the end of a range', async ({
	page
}) => {
	await page.clock.setFixedTime(new Date('2026-05-01T12:00:00'));
	await page.setViewportSize({ width: 960, height: 400 });
	await openDocsPage(page, 'date-picker');
	const picker = cardTitled(page, 'Selection modes').locator('[data-slot=date-picker]').last();
	// Opened, and the start chosen, with the keyboard: the browser then shows the focus of each day the
	// pointer moves over.
	await picker.locator('[data-slot=date-picker-trigger]').focus();
	await page.keyboard.press('Enter');
	const calendar = page.locator('[data-slot=date-picker-content]').filter({ visible: true });
	const box = await restingBoxOf(calendar);
	const start = calendar.getByRole('button', { name: /May 1,/ });
	await expect(start).toBeFocused();
	await page.keyboard.press('Enter');
	const end = calendar.getByRole('button', { name: /May 20,/ });
	// The top 16 px of the day shows.
	await end.evaluate((element) => {
		const scroller = element.closest('[data-slot=date-picker-content]')!;
		scroller.scrollTop +=
			element.getBoundingClientRect().top + 16 - scroller.getBoundingClientRect().bottom;
	});
	const scrolled = await calendar.evaluate((element) => element.scrollTop);
	const { x, width } = await boxOf(end);
	await page.mouse.move(x + width / 2, box.y + box.height - 6);
	await page.mouse.move(x + width / 2, box.y + box.height - 4);
	await expect(end).toBeFocused();
	expect(await calendar.evaluate((element) => element.scrollTop)).toBe(scrolled);
	await page.mouse.down();
	await page.mouse.up();
	// The calendar closes on a whole range.
	await expect(calendar).toHaveCount(0);
	await expect(page.locator('[data-range-end]')).toHaveAttribute('data-value', '2026-05-20');
});

test('the calendar fits a phone 360 px wide under the touch density', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 740 });
	await openDocsPage(page, 'date-picker');
	await useTouchDensity(page);
	await page.locator('[data-slot=date-picker-trigger]').first().click();
	const calendar = page.locator('[data-slot=date-picker-content]').filter({ visible: true });
	// The window less 8 px on each side.
	const box = await restingBoxOf(calendar);
	expect([box.x, box.width]).toEqual([8, 344]);
	expect(await calendar.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
	const day = await boxOf(calendar.locator('[data-part=table-cell-trigger]').first());
	expect(day.height).toBe(48);
	// A seventh of the 318 px inside the padding (12 px) and the border (1 px).
	expect(day.width).toBeCloseTo(318 / 7, 1);
});

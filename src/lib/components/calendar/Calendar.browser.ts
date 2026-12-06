/**
 * Browser tests of `Calendar`, on its docs page: a range is filled between its ends as one band
 * per week, the cells follow `--cell-size`, the arrows and the view switch are medium controls, a
 * disabled calendar dims its days, its weekday headers and its view switch, the view switch hands
 * the focus to the view it opens, and the keyboard draws the control ring around a day (raised over
 * the band), an arrow and the view switch.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, focusRingOf, openDocsPage, styleOf } from '../../../test/browser.js';

const transparent = 'rgba(0, 0, 0, 0)';

test('a range is one filled band per week, rounded at its ends', async ({ page }) => {
	await openDocsPage(page, 'calendar');
	// From Tuesday 10 to Thursday 19 March 2026, weeks starting on Monday (en-GB).
	const day = (date: string) =>
		cardTitled(page, 'A range').locator(`[data-part=table-cell-trigger][data-value="${date}"]`);
	const band = await styleOf(day('2026-03-12'), 'background-color');
	expect(band).not.toBe(transparent);
	for (const date of ['2026-03-11', '2026-03-15', '2026-03-16', '2026-03-18']) {
		expect(await styleOf(day(date), 'background-color'), date).toBe(band);
	}
	expect(await styleOf(day('2026-03-09'), 'background-color')).toBe(transparent);
	expect(await styleOf(day('2026-03-20'), 'background-color')).toBe(transparent);

	// The band has no gap between two days.
	const wednesday = await boxOf(day('2026-03-11'));
	const thursday = await boxOf(day('2026-03-12'));
	expect(thursday.x).toBeCloseTo(wednesday.x + wednesday.width, 1);

	const corners = (date: string) =>
		Promise.all(
			['border-top-left-radius', 'border-top-right-radius'].map((corner) =>
				styleOf(day(date), corner)
			)
		);
	// Its middle is square; its ends and the edges of each week are rounded outward (10 px, lg).
	expect(await corners('2026-03-12')).toEqual(['0px', '0px']);
	expect(await corners('2026-03-10')).toEqual(['10px', '0px']);
	expect(await corners('2026-03-15')).toEqual(['0px', '10px']);
	expect(await corners('2026-03-16')).toEqual(['10px', '0px']);
	expect(await corners('2026-03-19')).toEqual(['0px', '10px']);
});

test('the cells follow --cell-size, and the views keep their size', async ({ page }) => {
	await openDocsPage(page, 'calendar');
	const card = cardTitled(page, 'Cell size');
	const cell = await boxOf(card.locator('[data-slot=calendar-table-cell-trigger]').first());
	expect(cell.width).toBe(28);
	expect(cell.height).toBe(28);
	// Seven cells of 28 px.
	const view = await boxOf(card.locator('[data-slot=calendar-view]'));
	expect(view.width).toBe(196);
	expect((await boxOf(card.locator('[data-slot=calendar-table]').first())).width).toBe(196);
	// The 30 px view control, a 4 px gap, then seven rows of a 4 px margin and a 28 px cell.
	expect(view.height).toBe(258);
});

test('the arrows and the view switch are medium controls (30 px)', async ({ page }) => {
	await openDocsPage(page, 'calendar');
	const control = cardTitled(page, 'A range')
		.locator('[data-slot=calendar-view-control]')
		.filter({ visible: true });
	for (const slot of ['calendar-previous-trigger', 'calendar-next-trigger']) {
		const arrow = await boxOf(control.locator(`[data-slot=${slot}]`));
		expect([arrow.width, arrow.height], slot).toEqual([30, 30]);
	}
	expect((await boxOf(control.locator('[data-slot=calendar-view-trigger]'))).height).toBe(30);
});

test('a disabled calendar dims its days, headers and view switch by half', async ({ page }) => {
	await openDocsPage(page, 'calendar');
	const card = cardTitled(page, 'Disabled');
	// Tailwind reads this file for class names: a `:visible` selector would read as one.
	const visible = (slot: string) =>
		card.locator(`[data-slot=${slot}]`).filter({ visible: true }).first();
	expect(await styleOf(visible('calendar-table-cell-trigger'), 'opacity')).toBe('0.5');
	expect(await styleOf(visible('calendar-view-trigger'), 'opacity')).toBe('0.5');
	expect(await styleOf(visible('calendar-previous-trigger'), 'opacity')).toBe('0.5');
	expect(await styleOf(visible('calendar-table-header'), 'opacity')).toBe('0.5');
	// An enabled calendar's headers are at full opacity.
	const enabled = cardTitled(page, 'A range')
		.locator('[data-slot=calendar-table-header]')
		.filter({ visible: true })
		.first();
	expect(await styleOf(enabled, 'opacity')).toBe('1');
});

test('the view switch hands the focus to the view it opens', async ({ page }) => {
	await openDocsPage(page, 'calendar');
	const calendar = cardTitled(page, 'A range');
	const viewTrigger = calendar
		.locator('[data-slot=calendar-view-trigger]')
		.filter({ visible: true });
	await viewTrigger.focus();
	await page.keyboard.press('Enter');
	const focusedMonth = calendar.locator('[data-view=month][data-part=table-cell-trigger]:focus');
	await expect(focusedMonth).toHaveText('Mar');
	await page.keyboard.press('Enter');
	await expect(calendar.locator('[data-view=day][data-part=table-cell-trigger]:focus')).toHaveText(
		'10'
	);

	await viewTrigger.click();
	await expect(focusedMonth).toHaveText('Mar');
	await calendar.getByRole('button', { name: 'May 2026' }).click();
	await expect(calendar.locator('[data-view=day][data-part=table-cell-trigger]:focus')).toHaveText(
		'10'
	);
});

test('the keyboard draws the control ring around a day, an arrow and the view switch', async ({
	page
}) => {
	await openDocsPage(page, 'calendar');
	const calendar = cardTitled(page, 'A range');
	const day = calendar.locator('[data-part=table-cell-trigger][data-value="2026-03-12"]');
	await day.focus();
	await expect.poll(() => focusRingOf(day)).toBe('control');
	// Raised over the band of its neighbours, which would cover its ring.
	expect(await styleOf(day, 'z-index')).toBe('1');
	for (const slot of ['calendar-previous-trigger', 'calendar-view-trigger']) {
		const control = calendar.locator(`[data-slot=${slot}]`).first();
		await control.focus();
		await expect.poll(() => focusRingOf(control), slot).toBe('control');
	}
});

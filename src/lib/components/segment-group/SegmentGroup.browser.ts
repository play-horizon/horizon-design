/**
 * Browser tests of `SegmentGroup`, on its docs page: at every size the track is as high as a
 * control (no fractional height), and the `default` track is rounded as a `Button` of its size, its
 * segments inset by its border and padding, apart by the same padding, and the raised segment's
 * curve concentric inside it (its radius the track's less the inset); the track is sunken and the
 * raised segment a surface, the look of every segmented track; an icon-only segment is square, its
 * tooltip shown on keyboard focus, which draws the kit's control ring; the arrow keys reach a
 * segment that is off, which names itself and isn't chosen, and through a group that is off; a
 * group is a row by default, which it says (`aria-orientation`) and Left and Right move along, and
 * a column when vertical, which Up and Down move along, its segments as high as a row's, and the
 * underline's bar on its left edge.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	colourRgb,
	hasControlRing,
	isNear,
	openDocsPage,
	styleOf,
	tokenRgb
} from '../../../test/browser.js';

/**
 * Per size, in the cards' order: the control scale's height, `Button`'s radius at that size
 * (`rounded-md` 6 px at sm, `rounded-lg` 10 px at md and lg), and the segments' inset, the
 * track's 1 px border and its padding (3 px at sm and md, 4 px at lg), in pixels.
 */
const sizes = [
	{ size: 'sm', height: 26, radius: 6, inset: 4 },
	{ size: 'md', height: 30, radius: 10, inset: 4 },
	{ size: 'lg', height: 40, radius: 10, inset: 5 }
];

test('the default track is a control high and rounded as a Button', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const tracks = cardTitled(page, 'Default').locator('[data-slot=segment-group]');
	for (const [index, { size, height, radius }] of sizes.entries()) {
		const track = tracks.nth(index);
		expect((await boxOf(track)).height, size).toBe(height);
		expect(await styleOf(track, 'border-top-left-radius'), size).toBe(`${radius}px`);
	}
});

test('the segments sit inset in the track, the raised one concentric with it', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const tracks = cardTitled(page, 'Default').locator('[data-slot=segment-group]');
	for (const [index, { size, height, radius, inset }] of sizes.entries()) {
		const track = tracks.nth(index);
		const trackBox = await boxOf(track);
		const indicator = await boxOf(track.locator('[data-slot=segment-group-indicator]'));
		const [first, second] = await Promise.all(
			[0, 1].map((nth) => boxOf(track.locator('[data-slot=segment-group-item]').nth(nth)))
		);
		// The chosen segment, the first, is raised: inset from the track's top, left and bottom.
		expect(indicator.x - trackBox.x, size).toBeCloseTo(inset, 2);
		expect(indicator.y - trackBox.y, size).toBeCloseTo(inset, 2);
		expect(indicator.height, size).toBe(height - 2 * inset);
		expect(indicator.x, size).toBeCloseTo(first.x, 2);
		expect(indicator.width, size).toBeCloseTo(first.width, 2);
		// The next segment is as far from it as the segments are from the border: the padding.
		expect(second.x - (first.x + first.width), size).toBeCloseTo(inset - 1, 2);
		const raised = track.locator('[data-slot=segment-group-indicator]');
		expect(await styleOf(raised, 'border-top-left-radius'), size).toBe(`${radius - inset}px`);
	}
});

test('the underline track is a control high', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const tracks = cardTitled(page, 'Underline').locator('[data-slot=segment-group]');
	for (const [index, { size, height }] of sizes.entries()) {
		expect((await boxOf(tracks.nth(index))).height, size).toBe(height);
	}
});

test('a sunken track and a raised surface segment', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const track = cardTitled(page, 'Default').locator('[data-slot=segment-group]').first();
	const raised = track.locator('[data-slot=segment-group-indicator]');
	const fill = async (element: typeof track) =>
		colourRgb(page, await styleOf(element, 'background-color'));
	expect(isNear(await fill(track), await tokenRgb(page, '--sunken'))).toBe(true);
	expect(isNear(await fill(raised), await tokenRgb(page, '--surface'))).toBe(true);
	expect(await styleOf(raised, 'border-top-width')).toBe('0px');
});

test('an icon-only segment is square, named in a tooltip on keyboard focus', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const tracks = cardTitled(page, 'With icons').locator('[data-slot=segment-group]');
	// The tracks of sm, md and lg, after the one with labels: a segment is the track's height less
	// twice its inset (4, 4 and 5 px).
	for (const [index, side] of [18, 22, 30].entries()) {
		const segment = tracks
			.nth(index + 1)
			.locator('[data-slot=segment-group-item]')
			.first();
		const box = await boxOf(segment);
		expect(box.width, `${side}`).toBe(side);
		expect(box.height, `${side}`).toBe(side);
	}
	const labelled = tracks.first();
	const iconOnly = tracks.nth(1);
	await labelled.getByRole('radio', { name: 'List' }).focus();
	await page.keyboard.press('Tab');
	await expect(iconOnly.getByRole('radio', { name: 'List' })).toBeFocused();
	await expect(page.getByRole('tooltip', { name: 'List' })).toBeVisible();
	expect(await hasControlRing(iconOnly.locator('[data-slot=segment-group-item]').first())).toBe(
		true
	);
});

test('the arrow keys reach a segment that is off, which names itself and is not chosen', async ({
	page
}) => {
	await openDocsPage(page, 'segment-group');
	const card = cardTitled(page, 'A segment off');
	const grid = card.getByRole('radio', { name: 'Grid' });
	const map = card.getByRole('radio', { name: 'Map' });
	await grid.focus();
	await page.keyboard.press('ArrowRight');
	await expect(map).toBeFocused();
	await expect(map).not.toBeChecked();
	await expect(grid).toBeChecked();
	await expect(map).toHaveAttribute('aria-disabled', 'true');
	await expect(page.getByRole('tooltip', { name: 'Map' })).toBeVisible();
	await page.keyboard.press('Space');
	await expect(map).not.toBeChecked();
	await expect(grid).toBeChecked();
	const segment = card.locator('[data-slot=segment-group-item]').nth(2);
	expect(await styleOf(segment, 'opacity')).toBe('0.5');
});

test('the arrow keys move through a disabled group', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const playground = page.locator('[data-slot=playground]');
	await playground.getByRole('switch', { name: 'disabled', exact: true }).click({ force: true });
	const group = playground.locator('[data-slot=segment-group]');
	await expect(group).toHaveAttribute('aria-disabled', 'true');
	const radios = group.getByRole('radio');
	const checked = group.locator('input[type=radio]:checked');
	await checked.focus();
	const first = await checked.getAttribute('value');
	await page.keyboard.press('ArrowRight');
	const focused = group.locator('input[type=radio]:focus');
	await expect(focused).toHaveCount(1);
	expect(await focused.getAttribute('value')).not.toBe(first);
	expect(await radios.count()).toBeGreaterThan(1);
});

test('a group is a row by default, which Left and Right move along', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const track = cardTitled(page, 'Default').locator('[data-slot=segment-group]').nth(1);
	await expect(track).toHaveAttribute('aria-orientation', 'horizontal');
	const day = track.getByRole('radio', { name: 'Day' });
	const week = track.getByRole('radio', { name: 'Week' });
	const [dayBox, weekBox] = await Promise.all(
		[0, 1].map((nth) => boxOf(track.locator('[data-slot=segment-group-item]').nth(nth)))
	);
	expect(weekBox.y).toBe(dayBox.y);
	expect(weekBox.x).toBeGreaterThan(dayBox.x + dayBox.width);
	await day.focus();
	await page.keyboard.press('ArrowRight');
	await expect(week).toBeFocused();
	await expect(week).toBeChecked();
	await page.keyboard.press('ArrowLeft');
	await expect(day).toBeFocused();
	await expect(day).toBeChecked();
});

test('a vertical group is a column, which Up and Down move along', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const card = cardTitled(page, 'Vertical');
	const track = card.locator('[data-slot=segment-group]').first();
	await expect(track).toHaveAttribute('aria-orientation', 'vertical');
	const trackBox = await boxOf(track);
	const segments = track.locator('[data-slot=segment-group-item]');
	const [dayBox, weekBox] = await Promise.all([0, 1].map((nth) => boxOf(segments.nth(nth))));
	// An `md` segment, as in a row: 30 px less the 4 px inset at both ends, inset from the track's
	// edge, and 3 px (the padding) above the next one.
	expect(dayBox.height).toBe(22);
	expect(dayBox.x - trackBox.x).toBeCloseTo(4, 2);
	expect(dayBox.y - trackBox.y).toBeCloseTo(4, 2);
	expect(weekBox.x).toBe(dayBox.x);
	expect(weekBox.y - (dayBox.y + dayBox.height)).toBeCloseTo(3, 2);
	const raised = await boxOf(track.locator('[data-slot=segment-group-indicator]'));
	expect([raised.x, raised.y, raised.width, raised.height]).toEqual([
		dayBox.x,
		dayBox.y,
		dayBox.width,
		dayBox.height
	]);
	const day = track.getByRole('radio', { name: 'Day' });
	const week = track.getByRole('radio', { name: 'Week' });
	await day.focus();
	await page.keyboard.press('ArrowDown');
	await expect(week).toBeFocused();
	await expect(week).toBeChecked();
	await page.keyboard.press('ArrowUp');
	await expect(day).toBeFocused();
	await expect(day).toBeChecked();

	// The underline's bar runs along the column's left border, beside the chosen label.
	const views = card.locator('[data-slot=segment-group]').nth(1);
	await expect(views).toHaveAttribute('aria-orientation', 'vertical');
	const viewsBox = await boxOf(views);
	const chosen = await boxOf(views.locator('[data-slot=segment-group-item]').first());
	const bar = await boxOf(views.locator('[data-slot=segment-group-indicator]'));
	expect(bar.x).toBeCloseTo(viewsBox.x, 2);
	expect(bar.width).toBe(2);
	expect(bar.y).toBeCloseTo(chosen.y, 2);
	expect(bar.height).toBeCloseTo(chosen.height, 2);
});

/**
 * Browser tests of `SegmentGroup`, on its docs page: at every size the track is as high as a
 * control (no fractional height), and the `default` track is rounded as a `Button` of its size, its
 * segments inset by its border and padding, apart by the same padding, and the raised segment's
 * curve concentric inside it (its radius the track's less the inset); the track is sunken and the
 * raised segment a surface, the look of every segmented track; the solid track is a control high, its
 * segments all as wide, its chosen one filled in the text's colour under a readable label, before the
 * page is hydrated too; an icon-only segment is square, its
 * tooltip shown on keyboard focus, which draws the kit's control ring; the arrow keys reach a
 * segment that is off, which names itself and isn't chosen, and through a group that is off; a
 * group is a row by default, which it says (`aria-orientation`) and Left and Right move along, and
 * a column when vertical, which Up and Down move along, its segments as high as a row's, and the
 * underline's bar on its left edge; and what follows a label or an icon (`itemEnd`) stays inside its
 * segment, the others keeping their width; and the raised segment follows the chosen one as another
 * grows before it, as another goes away, and as the group's own width moves them all,
 * exactly, whatever the root font size; and
 * a group is as wide as its segments, and a column as high, in a flex row, a flex column or a grid
 * that would stretch it, unless its classes say otherwise; and a segment's close button stays inside
 * the segment, over the indicator of the chosen one, and closes its segment without choosing it.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	colourRgb,
	hasControlRing,
	insetsOf,
	isNear,
	layOutStretching,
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

test('the solid track is a control high, its label readable on the filled segment', async ({
	page
}) => {
	await openDocsPage(page, 'segment-group');
	const tracks = cardTitled(page, 'Solid').locator('[data-slot=segment-group]');
	for (const [index, { size, height }] of sizes.entries()) {
		const track = tracks.nth(index);
		expect((await boxOf(track)).height, size).toBe(height);
		const widths = await track
			.locator('[data-slot=segment-group-item]')
			.evaluateAll((segments) => segments.map((one) => one.getBoundingClientRect().width));
		expect(Math.max(...widths) - Math.min(...widths), size).toBeLessThan(0.1);
		const chosen = track.locator('[data-slot=segment-group-item][data-state=checked]');
		const filled = track.locator('[data-slot=segment-group-indicator]');
		const fill = await colourRgb(page, await styleOf(filled, 'background-color'));
		expect(isNear(fill, await tokenRgb(page, '--fg')), size).toBe(true);
		const text = await colourRgb(page, await styleOf(chosen, 'color'));
		expect(isNear(text, await tokenRgb(page, '--background')), size).toBe(true);
		const other = track.locator('[data-slot=segment-group-item]:not([data-state=checked])').first();
		const quiet = await colourRgb(page, await styleOf(other, 'color'));
		expect(isNear(quiet, await tokenRgb(page, '--fg-2')), size).toBe(true);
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

test("a solid row's icons stay inside it, all as wide", async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const track = cardTitled(page, 'Solid').locator('[data-slot=segment-group]').last();
	const segments = track.locator('[data-slot=segment-group-item]');
	await track.evaluate((element) => element.style.setProperty('width', '450px'));
	const trackBox = await boxOf(track);
	for (const segment of await segments.all()) {
		const box = await boxOf(segment);
		// An `md` segment: 30 px less the track's inset at both ends.
		expect(box.height).toBe(22);
		// 450 px less the 4 px insets and the two 3 px gaps, in three.
		expect(box.width).toBeCloseTo((450 - 8 - 6) / 3, 1);
		expect(box.x + box.width).toBeLessThanOrEqual(trackBox.x + trackBox.width);
	}
});

test("a solid column's segments are as high as the default one's", async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const tracks = cardTitled(page, 'Vertical').locator('[data-variant=solid]');
	// A control's height (26, 30, 40 px) less the track's inset at both ends (4, 4, 5 px).
	for (const [index, height] of [18, 22, 30].entries()) {
		const segment = tracks.nth(index).locator('[data-slot=segment-group-item]').first();
		expect((await boxOf(segment)).height).toBe(height);
	}
});

test.describe('before the page is hydrated', () => {
	test.use({ javaScriptEnabled: false });

	test('the chosen segment of a solid track is filled', async ({ page }) => {
		await page.goto('segment-group');
		const chosen = page
			.locator('[data-variant=solid] [data-slot=segment-group-item][data-state=checked]')
			.first();
		await expect(chosen).toHaveCSS(
			'background-color',
			await styleOf(page.locator('body'), 'color')
		);
	});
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
	const views = card.locator('[data-slot=segment-group][data-variant=underline]');
	await expect(views).toHaveAttribute('aria-orientation', 'vertical');
	const viewsBox = await boxOf(views);
	const chosen = await boxOf(views.locator('[data-slot=segment-group-item]').first());
	const bar = await boxOf(views.locator('[data-slot=segment-group-indicator]'));
	expect(bar.x).toBeCloseTo(viewsBox.x, 2);
	expect(bar.width).toBe(2);
	expect(bar.y).toBeCloseTo(chosen.y, 2);
	expect(bar.height).toBeCloseTo(chosen.height, 2);
});

test('what follows an icon widens its segment alone', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const track = cardTitled(page, 'After the label').locator('[data-slot=segment-group]').nth(1);
	expect((await boxOf(track)).height).toBe(30);
	const segments = track.locator('[data-slot=segment-group-item]');
	const segment = await boxOf(segments.nth(0));
	const end = await boxOf(segments.nth(0).locator('[data-slot=segment-group-item-end]'));
	expect(segment.height).toBe(22);
	// 6 px of padding, the 16 px icon and a 6 px gap before it, 6 px of padding after it.
	expect(end.x - segment.x).toBeCloseTo(28, 1);
	expect(segment.x + segment.width - (end.x + end.width)).toBeCloseTo(6, 1);
	// Nothing follows the second one's icon: it stays square.
	expect((await boxOf(segments.nth(1))).width).toBe(22);
	await expect(track.getByRole('radio', { name: 'List', exact: true })).toHaveCount(1);
});

test('the raised segment follows the chosen one as a segment before it grows', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const playground = page.locator('[data-slot=playground]');
	const segments = playground.locator('[data-slot=segment-group-item]');
	const raised = playground.locator('[data-slot=segment-group-indicator]');
	const grid = segments.nth(1);
	await grid.click();
	const before = await boxOf(grid);
	await expect.poll(async () => (await boxOf(raised)).x).toBeCloseTo(before.x, 1);
	const toggle = playground.getByRole('switch', { name: 'itemEnd', exact: true });
	await toggle.click({ force: true });
	await expect(segments.nth(0).locator('[data-slot=segment-group-item-end]')).toBeVisible();
	// The playground centres the group, so the start is measured from the first segment's.
	const distance = async (from: typeof grid, to: typeof grid) =>
		(await boxOf(to)).x - (await boxOf(from)).x;
	const moved = await distance(segments.nth(0), grid);
	expect(moved).toBeGreaterThan(30);
	await expect.poll(() => distance(segments.nth(0), raised)).toBeCloseTo(moved, 1);
	await toggle.click({ force: true });
	await expect(playground.locator('[data-slot=segment-group-item-end]')).toHaveCount(0);
	await expect.poll(() => distance(grid, raised)).toBeCloseTo(0, 1);
});

test('the raised segment follows the chosen one as the segments move without a change of size', async ({
	page
}) => {
	await openDocsPage(page, 'segment-group');
	const track = page.locator('[data-slot=playground] [data-slot=segment-group]');
	const raised = track.locator('[data-slot=segment-group-indicator]');
	const segments = track.locator('[data-slot=segment-group-item]');
	const [grid, map] = [segments.filter({ hasText: 'Grid' }), segments.filter({ hasText: 'Map' })];
	const isUnder = async (segment: typeof grid) =>
		expect
			.poll(async () => Math.abs((await boxOf(raised)).x - (await boxOf(segment)).x))
			.toBeLessThan(0.05);
	await grid.click();
	await isUnder(grid);

	await track.evaluate((group) => {
		Object.assign(group.style, { width: '400px', justifyContent: 'space-between' });
	});
	await isUnder(grid);

	await segments.first().evaluate((segment) => segment.remove());
	await isUnder(grid);
	await map.click();
	await isUnder(map);
	await grid.click();
	await isUnder(grid);
});

test('the raised segment stays on the chosen one when a rem is not 16 px', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	await page.evaluate(() => (document.documentElement.style.fontSize = '18px'));
	const tracks = cardTitled(page, 'Default').locator('[data-slot=segment-group]');
	for (const track of await tracks.all()) {
		const raised = track.locator('[data-slot=segment-group-indicator]');
		for (const segment of await track.locator('[data-slot=segment-group-item]').all()) {
			await segment.click();
			for (const side of ['x', 'y', 'width', 'height'] as const) {
				await expect
					.poll(async () => Math.abs((await boxOf(raised))[side] - (await boxOf(segment))[side]))
					.toBeLessThan(0.05);
			}
		}
	}
});

/**
 * The space around a group's segments: the default and the solid track's border and padding at `md`, 1 + 3 px,
 * and the underline's 1 px border, under a row or left of a column.
 */
const insets = {
	default: { left: 4, top: 4, right: 4, bottom: 4 },
	row: { left: 0, top: 0, right: 0, bottom: 1 },
	column: { left: 1, top: 0, right: 0, bottom: 0 }
};

test('a row is as wide as its segments in a flex column or a grid', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const column = page.getByTestId('column');
	const groups = column.locator('[data-slot=segment-group]');
	for (const layout of ['column', 'grid'] as const) {
		await layOutStretching(column, layout);
		// Each variant, natural then with `w-full`, in a parent of 320 px.
		for (const [index, expected] of [insets.default, insets.default, insets.row].entries()) {
			const natural = groups.nth(2 * index);
			const segments = natural.locator('[data-slot=segment-group-item]');
			const around = await insetsOf(natural, segments.first(), segments.last());
			expect(around.left, layout).toBeCloseTo(expected.left, 1);
			expect(around.right, layout).toBeCloseTo(expected.right, 1);
			expect((await boxOf(natural)).width, layout).toBeLessThan(320);
			expect((await boxOf(groups.nth(2 * index + 1))).width, layout).toBe(320);
		}
	}
});

test('a class of flex-1 gives a row what is left of a flex row', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const column = page.getByTestId('column');
	await layOutStretching(column, 'row');
	const group = column.locator('[data-slot=segment-group]').first();
	await group.evaluate((element) => {
		element.classList.add('flex-1');
		element.parentElement?.replaceChildren(element);
	});
	expect((await boxOf(group)).width).toBe(320);
});

test('a column is as wide and as high as its segments, whatever stretches it', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	// The default one, then the underline.
	const groups = cardTitled(page, 'Vertical').locator(
		'[data-slot=segment-group]:not([data-variant=solid])'
	);
	// The card's own row stretches nothing: each group is as wide there as its widest segment. The
	// segments fill a wider group, so the space around them wouldn't tell.
	const widths = [(await boxOf(groups.nth(0))).width, (await boxOf(groups.nth(1))).width];
	for (const layout of ['row', 'column', 'grid'] as const) {
		await layOutStretching(groups.first().locator('..'), layout);
		for (const [index, expected] of [insets.default, insets.column].entries()) {
			const segments = groups.nth(index).locator('[data-slot=segment-group-item]');
			const around = await insetsOf(groups.nth(index), segments.first(), segments.last());
			for (const side of ['left', 'top', 'right', 'bottom'] as const) {
				expect(around[side], `${layout}, ${side}`).toBeCloseTo(expected[side], 1);
			}
			expect((await boxOf(groups.nth(index))).width, layout).toBeCloseTo(widths[index], 1);
		}
	}
});

test('a close button sits in its segment, and closes it without choosing it', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const group = cardTitled(page, 'With close buttons').locator('[data-slot=segment-group]');
	const segments = group.locator('[data-slot=segment-group-item]');
	const buttons = group.locator('[data-slot=segment-group-item-close]');
	await expect(buttons).toHaveCount(3);
	for (const index of [0, 1, 2]) {
		const segment = await boxOf(segments.nth(index));
		const button = await boxOf(buttons.nth(index));
		expect(button.x).toBeGreaterThan(segment.x);
		expect(button.x + button.width).toBeLessThanOrEqual(segment.x + segment.width);
		expect(button.y).toBeGreaterThanOrEqual(segment.y);
		expect(button.y + button.height).toBeLessThanOrEqual(segment.y + segment.height);
	}
	const chosen = await boxOf(segments.first());
	const indicator = await boxOf(group.locator('[data-slot=segment-group-indicator]'));
	expect(indicator.x).toBeCloseTo(chosen.x, 2);
	expect(indicator.width).toBeCloseTo(chosen.width, 2);

	await group.getByRole('button', { name: 'Close Levels' }).click();
	await expect(group.getByRole('radio', { name: 'Levels' })).toHaveCount(0);
	await expect(group.getByRole('radio', { name: 'Main' })).toBeChecked();
	await segments.last().click({ button: 'middle' });
	await expect(group.getByRole('radio', { name: 'Sounds' })).toHaveCount(0);
	await expect(group.getByRole('radio', { name: 'Main' })).toBeChecked();
});

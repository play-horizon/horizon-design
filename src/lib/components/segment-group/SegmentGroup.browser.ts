/**
 * Browser tests of `SegmentGroup`, on its docs page: at every size the track is as high as a
 * control (no fractional height), and the `default` track is rounded as a `Button` of its size,
 * with the raised segment's curve concentric inside it; the track is sunken and the raised segment
 * a surface, the look of every segmented track; an icon-only segment is square, its tooltip shown
 * on keyboard focus, which draws the kit's control ring; the arrow keys reach a segment that is
 * off, which names itself and isn't chosen, and through a group that is off.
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
 * Per size, in the cards' order: the control scale's height, and `Button`'s radius at that size
 * (`rounded-md` 6 px at sm, `rounded-lg` 10 px at md and lg), in pixels.
 */
const sizes = [
	{ size: 'sm', height: 26, radius: 6 },
	{ size: 'md', height: 30, radius: 10 },
	{ size: 'lg', height: 40, radius: 10 }
];

test('the default track is a control high and rounded as a Button', async ({ page }) => {
	await openDocsPage(page, 'segment-group');
	const tracks = cardTitled(page, 'Default').locator('[data-slot=segment-group]');
	for (const [index, { size, height, radius }] of sizes.entries()) {
		const track = tracks.nth(index);
		expect((await boxOf(track)).height, size).toBe(height);
		expect(await styleOf(track, 'border-top-left-radius'), size).toBe(`${radius}px`);
		// The segment sits inside the track's 1 px border and 2 px padding.
		const indicator = track.locator('[data-slot=segment-group-indicator]');
		expect((await boxOf(indicator)).height, size).toBe(height - 6);
		expect(await styleOf(indicator, 'border-top-left-radius'), size).toBe(`${radius - 3}px`);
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
	// The tracks of sm, md and lg, after the one with labels: a segment is 6 px less than the track.
	for (const [index, side] of [20, 24, 34].entries()) {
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

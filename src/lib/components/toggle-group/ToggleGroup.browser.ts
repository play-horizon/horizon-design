/**
 * Browser tests of `ToggleGroup`, on its docs page: with icon or text items, the track is as high
 * as an `md` control, sunken, and a pressed item raised on it as a surface; an icon-only item is
 * square, 4 px inside the track and rounded concentrically with it, and the keyboard draws the
 * kit's control ring on it; the arrow keys reach an item that is off, which shows its tooltip and
 * refuses presses; and the group is as wide as its items, and a column as high, in a flex row, a flex
 * column or a grid that would stretch it, unless its classes say otherwise.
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

test('the track is an md control high (30 px)', async ({ page }) => {
	await openDocsPage(page, 'toggle-group');
	for (const title of ['Icons', 'Icons and labels', 'Text items']) {
		const track = cardTitled(page, title).locator('[data-slot=toggle-group]');
		expect((await boxOf(track)).height, title).toBe(30);
	}
});

test('a sunken track, pressed items raised as a surface', async ({ page }) => {
	await openDocsPage(page, 'toggle-group');
	const track = cardTitled(page, 'Icons').locator('[data-slot=toggle-group]');
	const fill = async (element: typeof track) =>
		colourRgb(page, await styleOf(element, 'background-color'));
	expect(isNear(await fill(track), await tokenRgb(page, '--sunken'))).toBe(true);
	const surface = await tokenRgb(page, '--surface');
	expect(isNear(await fill(track.getByRole('button', { name: 'Bold' })), surface)).toBe(true);
	expect(isNear(await fill(track.getByRole('button', { name: 'Italic' })), surface)).toBe(true);
	expect(await styleOf(track.getByRole('button', { name: 'Underline' }), 'background-color')).toBe(
		'rgba(0, 0, 0, 0)'
	);
});

test('an icon-only item is a 22 px square with the control ring', async ({ page }) => {
	await openDocsPage(page, 'toggle-group');
	const track = cardTitled(page, 'Icons').locator('[data-slot=toggle-group]');
	const bold = track.getByRole('button', { name: 'Bold' });
	// The track's 30 px less its 1 px border and 3 px padding at both ends, its radius (10 px) less
	// the same 4 px.
	const box = await boxOf(bold);
	const trackBox = await boxOf(track);
	expect(box.width).toBe(22);
	expect(box.height).toBe(22);
	expect(box.x - trackBox.x).toBeCloseTo(4, 2);
	expect(box.y - trackBox.y).toBeCloseTo(4, 2);
	expect(await styleOf(bold, 'border-top-left-radius')).toBe('6px');
	await bold.focus();
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Tab');
	await expect(bold).toBeFocused();
	expect(await hasControlRing(bold)).toBe(true);
	await expect(page.getByRole('tooltip', { name: 'Bold' })).toBeVisible();
});

test('the arrow keys reach an item that is off, which names itself and stays unpressed', async ({
	page
}) => {
	await openDocsPage(page, 'toggle-group');
	const card = cardTitled(page, 'An item off');
	const underline = card.getByRole('button', { name: 'Underline' });
	await card.getByRole('button', { name: 'Italic' }).focus();
	await page.keyboard.press('ArrowRight');
	await expect(underline).toBeFocused();
	await expect(underline).toHaveAttribute('aria-disabled', 'true');
	await expect(page.getByRole('tooltip', { name: 'Underline' })).toBeVisible();
	await page.keyboard.press('Space');
	await expect(underline).toHaveAttribute('aria-pressed', 'false');
	expect(await styleOf(underline, 'opacity')).toBe('0.5');
});

test('a group is a row, which Left and Right move along', async ({ page }) => {
	await openDocsPage(page, 'toggle-group');
	const track = cardTitled(page, 'Text items').locator('[data-slot=toggle-group]');
	await expect(track).toHaveAttribute('data-orientation', 'horizontal');
	const open = track.getByRole('button', { name: 'Open' });
	const full = track.getByRole('button', { name: 'Full' });
	expect((await boxOf(full)).y).toBe((await boxOf(open)).y);
	await open.focus();
	await page.keyboard.press('ArrowDown');
	await expect(open).toBeFocused();
	await page.keyboard.press('ArrowRight');
	await expect(full).toBeFocused();
	await page.keyboard.press('ArrowLeft');
	await expect(open).toBeFocused();
});

test('a vertical group is a column, which Up and Down move along', async ({ page }) => {
	await openDocsPage(page, 'toggle-group');
	const track = cardTitled(page, 'Vertical').locator('[data-slot=toggle-group]');
	await expect(track).toHaveAttribute('data-orientation', 'vertical');
	const online = track.getByRole('button', { name: 'Online' });
	const friends = track.getByRole('button', { name: 'Friends' });
	const [onlineBox, friendsBox] = await Promise.all([boxOf(online), boxOf(friends)]);
	// 22 px items, 3 px apart, one under the other.
	expect(friendsBox.x).toBe(onlineBox.x);
	expect(friendsBox.y - (onlineBox.y + onlineBox.height)).toBeCloseTo(3, 2);
	await online.focus();
	await page.keyboard.press('ArrowRight');
	await expect(online).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(friends).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await expect(online).toBeFocused();
});

test('a row is as wide as its items in a flex column or a grid', async ({ page }) => {
	await openDocsPage(page, 'toggle-group');
	const column = page.getByTestId('column');
	const [natural, stretched] = [0, 1].map((nth) =>
		column.locator('[data-slot=toggle-group]').nth(nth)
	);
	const items = natural.locator('[data-slot=toggle-group-item]');
	for (const layout of ['column', 'grid'] as const) {
		await layOutStretching(column, layout);
		// The track's border and padding, 1 + 3 px, then the items.
		const around = await insetsOf(natural, items.first(), items.last());
		expect(around.left, layout).toBeCloseTo(4, 1);
		expect(around.right, layout).toBeCloseTo(4, 1);
		expect((await boxOf(natural)).width, layout).toBeLessThan(320);
		expect((await boxOf(stretched)).width, layout).toBe(320);
	}
});

test('a column is as wide and as high as its items, whatever stretches it', async ({ page }) => {
	await openDocsPage(page, 'toggle-group');
	const group = cardTitled(page, 'Vertical').locator('[data-slot=toggle-group]');
	const items = group.locator('[data-slot=toggle-group-item]');
	// Outside a flex or grid parent, the group is as wide as its widest item. The items fill a wider
	// group, so the space around them wouldn't tell.
	const { width } = await boxOf(group);
	for (const layout of ['row', 'column', 'grid'] as const) {
		await layOutStretching(group.locator('..'), layout);
		const around = await insetsOf(group, items.first(), items.last());
		for (const side of ['left', 'top', 'right', 'bottom'] as const) {
			expect(around[side], `${layout}, ${side}`).toBeCloseTo(4, 1);
		}
		expect((await boxOf(group)).width, layout).toBeCloseTo(width, 1);
	}
});

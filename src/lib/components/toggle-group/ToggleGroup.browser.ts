/**
 * Browser tests of `ToggleGroup`, on its docs page: with icon or text items, the track is as high
 * as an `md` control, sunken, and a pressed item raised on it as a surface; an icon-only item is
 * square, and the keyboard draws the kit's control ring on it; the arrow keys reach an item that is
 * off, which shows its tooltip and refuses presses.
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

test('an icon-only item is a 24 px square with the control ring', async ({ page }) => {
	await openDocsPage(page, 'toggle-group');
	const bold = cardTitled(page, 'Icons').getByRole('button', { name: 'Bold' });
	const box = await boxOf(bold);
	expect(box.width).toBe(24);
	expect(box.height).toBe(24);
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

/**
 * Browser tests of `TagPicker`, on its docs page: a tag focused from the keyboard draws the
 * controls' focus ring, 2 px wide and 2 px outside its box, and a click draws none; a tag past
 * `max` is dimmed to 0.5, as every disabled control.
 * @module
 */
import { expect, test } from '@playwright/test';
import { cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { tokenColour } from '../../../test/token.js';

test('a tag focused from the keyboard draws the ring 2 px outside its box', async ({ page }) => {
	await openDocsPage(page, 'tag-picker');
	const card = cardTitled(page, 'Game tags');
	const tags = card.getByRole('group', { name: 'Game tags' }).getByRole('button');
	await card.locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	await expect(tags.first()).toBeFocused();
	// The offset's 2 px band in the page's colour, then the 2 px primary ring: 4 px in all.
	const shadow = await styleOf(tags.first(), 'box-shadow');
	expect(shadow).toContain('0px 0px 0px 2px');
	expect(shadow).toContain(`${await tokenColour(page, '--primary-strong')} 0px 0px 0px 4px`);
});

test('a click on a tag draws no ring', async ({ page }) => {
	await openDocsPage(page, 'tag-picker');
	const tag = cardTitled(page, 'Game tags').getByRole('button').first();
	await tag.click();
	await expect(tag).toBeFocused();
	expect(await styleOf(tag, 'box-shadow')).toBe('none');
});

test('a tag past the maximum is dimmed to 0.5', async ({ page }) => {
	await openDocsPage(page, 'tag-picker');
	const tags = cardTitled(page, 'Game tags').getByRole('group', { name: 'Game tags' });
	// Parkour and platformer are chosen; a third reaches the card's maximum of 3.
	await tags.getByRole('button', { name: 'Adventure', exact: true }).click();
	const action = tags.getByRole('button', { name: 'Action', exact: true });
	await expect(action).toBeDisabled();
	expect(await styleOf(action, 'opacity')).toBe('0.5');
});

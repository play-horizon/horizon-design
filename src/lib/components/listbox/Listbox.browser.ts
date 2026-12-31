/**
 * Browser tests of `Listbox`, on its docs page: a click on an option draws no focus ring, on the
 * list or on an option, while keyboard focus rings the highlighted option; the list is a sunken,
 * bordered box; a chosen option is tinted, over the surface fill of the highlight; an icon-only
 * option shows its label as a tooltip, under the keyboard only while the list has the focus.
 * @module
 */
import { expect, test } from '@playwright/test';
import { cardTitled, openDocsPage, styleOf, pointTo } from '../../../test/browser.js';
import { tokenColour } from '../../../test/token.js';

test('a click draws no focus ring, keyboard focus rings the highlighted option', async ({
	page
}) => {
	await openDocsPage(page, 'listbox');
	const card = cardTitled(page, 'Horizontal');
	const list = card.locator('[data-part=content]');
	const options = card.locator('[data-slot=listbox-item]');
	await options.nth(1).click();
	await expect(list).toBeFocused();
	expect(await styleOf(list, 'outline-style')).toBe('none');
	for (const index of [0, 1, 2]) {
		expect(await styleOf(options.nth(index), 'box-shadow')).toBe('none');
	}

	await page.keyboard.press('ArrowRight');
	const highlighted = card.locator('[data-slot=listbox-item][data-highlighted]');
	await expect(highlighted).toHaveCount(1);
	expect(await styleOf(highlighted, 'box-shadow')).toContain(
		await tokenColour(page, '--primary-strong')
	);
});

test('the list is a sunken, bordered box, without a shadow', async ({ page }) => {
	await openDocsPage(page, 'listbox');
	const list = cardTitled(page, 'Horizontal').locator('[data-part=content]');
	expect(await styleOf(list, 'background-color')).toBe(await tokenColour(page, '--sunken'));
	expect(await styleOf(list, 'border-top-color')).toBe(await tokenColour(page, '--border'));
	expect(await styleOf(list, 'box-shadow')).toBe('none');
});

test('a chosen option is tinted, over the highlight fill when highlighted too', async ({
	page
}) => {
	await openDocsPage(page, 'listbox');
	const card = cardTitled(page, 'Horizontal');
	const chosen = card.locator('[data-slot=listbox-item][data-state=checked]');
	const tint = `linear-gradient(to right, ${await tokenColour(page, '--primary-subtle')} 0%, ${await tokenColour(page, '--primary-subtle')} 100%)`;
	expect(await styleOf(chosen, 'background-image')).toBe(tint);
	await expect(chosen.locator('[data-part=item-indicator]')).toBeVisible();
	const other = card.locator('[data-slot=listbox-item][data-state=unchecked]').first();
	expect(await styleOf(other, 'background-image')).toBe('none');

	// The keyboard highlights the chosen option, the second: the surface fill lies under the tint.
	await card.locator('[data-part=content]').focus();
	await page.keyboard.press('Home');
	await page.keyboard.press('ArrowRight');
	await expect(chosen).toHaveAttribute('data-highlighted');
	expect(await styleOf(chosen, 'background-color')).toBe(await tokenColour(page, '--surface'));
	expect(await styleOf(chosen, 'background-image')).toBe(tint);
});

test('an icon-only option shows its label as a tooltip, under the pointer and the keyboard', async ({
	page
}) => {
	await openDocsPage(page, 'listbox');
	const list = cardTitled(page, 'Icons').getByRole('listbox', {
		name: 'Text alignment, icons only'
	});
	await pointTo(list.getByRole('option', { name: 'Align right' }));
	await expect(page.getByRole('tooltip', { name: 'Align right' })).toBeVisible();

	await page.mouse.move(0, 0);
	await expect(page.getByRole('tooltip')).toHaveCount(0);
	await list.focus();
	await page.keyboard.press('End');
	await expect(page.getByRole('tooltip', { name: 'Align right' })).toBeVisible();
});

test("an icon-only option's tooltip hides when the focus leaves the list", async ({ page }) => {
	await openDocsPage(page, 'listbox');
	const list = cardTitled(page, 'Icons').getByRole('listbox', {
		name: 'Text alignment, icons only'
	});
	await list.getByRole('option', { name: 'Align left' }).click();
	await page.mouse.move(0, 0);
	await page.keyboard.press('ArrowRight');
	await expect(page.getByRole('tooltip', { name: 'Align centre' })).toBeVisible();

	await page.keyboard.press('Tab');
	await expect(list).not.toBeFocused();
	await expect(page.getByRole('tooltip')).toHaveCount(0);
});

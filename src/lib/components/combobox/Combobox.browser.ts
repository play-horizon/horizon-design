/**
 * Browser tests of `Combobox`, on its docs page: the field is drawn with the field recipe, 26, 30
 * and 40 px high at `sm`, `md` and `lg`; typed text stops before the open button, the invalid state
 * turns the border danger, the disabled one is dimmed, the list stays within a short viewport,
 * scrolls and grows from the field, a chosen option is tinted beside its check, the label sits
 * 6 px above the field, and text typed before the page hydrates survives hydration and filters the
 * options.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf, restingBoxOf } from '../../../test/browser.js';
import { expectFieldRecipe } from '../../../test/field.js';
import { tokenColour } from '../../../test/token.js';
import { openDocsPageBeforeHydration } from '../../../test/hydration.js';

test('the field recipe, at every size', async ({ page }) => {
	await openDocsPage(page, 'combobox');
	const inputs = cardTitled(page, 'Sizes').locator('[data-slot=combobox-input]');
	for (const [index, height] of [26, 30, 40].entries()) {
		const input = inputs.nth(index);
		expect((await boxOf(input)).height).toBe(height);
		await expectFieldRecipe(input);
	}
});

test('a chosen option is tinted beside its check, not filled as the highlighted one', async ({
	page
}) => {
	await openDocsPage(page, 'combobox');
	const card = cardTitled(page, 'Sizes');
	await card.locator('[data-part=trigger]').nth(1).click();
	const list = page.getByRole('listbox');
	await list.getByRole('option', { name: 'Vue' }).click();
	await card.locator('[data-part=trigger]').nth(1).click();
	const chosen = list.getByRole('option', { name: 'Vue' });
	await expect(chosen).toBeVisible();
	const tint = await tokenColour(page, '--primary-subtle');
	expect(await styleOf(chosen, 'background-image')).toBe(
		`linear-gradient(to right, ${tint} 0%, ${tint} 100%)`
	);
	await expect(chosen.locator('[data-part=item-indicator]')).toBeVisible();
	const other = list.getByRole('option', { name: 'Solid' });
	await other.hover();
	await expect(other).toHaveAttribute('data-highlighted');
	expect(await styleOf(other, 'background-color')).toBe(await tokenColour(page, '--hover'));
	expect(await styleOf(other, 'background-image')).toBe('none');
	expect(await styleOf(chosen, 'background-color')).toBe('rgba(0, 0, 0, 0)');
});

test('typed text stops before the open button', async ({ page }) => {
	await openDocsPage(page, 'combobox');
	const card = cardTitled(page, 'Single and multiple');
	const input = card.locator('[data-slot=combobox-input]').first();
	const inputBox = await boxOf(input);
	const paddingRight = Number.parseFloat(await styleOf(input, 'padding-right'));
	const borderRight = Number.parseFloat(await styleOf(input, 'border-right-width'));
	const textEnd = inputBox.x + inputBox.width - borderRight - paddingRight;
	const button = await boxOf(card.locator('[data-part=trigger]').first());
	expect(textEnd).toBeLessThanOrEqual(button.x);
});

test('an invalid field has a danger border', async ({ page }) => {
	await openDocsPage(page, 'combobox');
	const input = cardTitled(page, 'States').locator('[data-slot=combobox-input]').nth(1);
	expect(await styleOf(input, 'border-top-color')).toBe(await tokenColour(page, '--danger'));
});

test('a disabled field is dimmed, its open button with it', async ({ page }) => {
	await openDocsPage(page, 'combobox');
	const control = cardTitled(page, 'States').locator('[data-part=control]').first();
	expect(await styleOf(control.locator('[data-slot=combobox-input]'), 'opacity')).toBe('0.5');
	const trigger = control.locator('[data-part=trigger]');
	await expect(trigger).toBeDisabled();
	expect(await styleOf(trigger, 'opacity')).toBe('0.5');
	expect(await styleOf(control, 'opacity')).toBe('1');
});

test('the list stays within a short viewport and scrolls', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 260 });
	await openDocsPage(page, 'combobox');
	const input = cardTitled(page, 'Single and multiple').locator('[data-slot=combobox-input]');
	await input.first().scrollIntoViewIfNeeded();
	await input.first().click();
	const content = page.locator('[data-slot=combobox-content]').filter({ visible: true });
	const box = await restingBoxOf(content);
	expect(box.y).toBeGreaterThanOrEqual(0);
	expect(box.y + box.height).toBeLessThanOrEqual(260);
	const [scrollHeight, clientHeight] = await content.evaluate((element) => [
		element.scrollHeight,
		element.clientHeight
	]);
	expect(scrollHeight).toBeGreaterThan(clientHeight);
});

test('the label sits 6 px above the field', async ({ page }) => {
	await openDocsPage(page, 'combobox');
	const card = cardTitled(page, 'Single and multiple');
	const label = await boxOf(card.locator('[data-slot=combobox-label]').first());
	const input = await boxOf(card.locator('[data-slot=combobox-input]').first());
	expect(input.y - (label.y + label.height)).toBeCloseTo(6, 1);
});

test('the list grows from the field', async ({ page }) => {
	await openDocsPage(page, 'combobox');
	const field = cardTitled(page, 'Single and multiple')
		.locator('[data-slot=combobox-input]')
		.first();
	await field.click();
	const content = page.locator('[data-slot=combobox-content]').filter({ visible: true });
	// It grows from the middle of the field's edge next to it: its bottom edge when the list is
	// below, its top edge when the list is flipped above.
	const box = await restingBoxOf(content);
	const fieldBox = await boxOf(field);
	const [originX, originY] = (await styleOf(content, 'transform-origin'))
		.split(' ')
		.map(parseFloat);
	expect(originX).toBeCloseTo(fieldBox.x + fieldBox.width / 2 - box.x, 0);
	const above = (await content.getAttribute('data-placement'))?.startsWith('top');
	expect(originY).toBeCloseTo((above ? fieldBox.y : fieldBox.y + fieldBox.height) - box.y, 0);
});

test('text typed before hydration survives it and filters the options', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'combobox');
	const field = page.getByRole('combobox', { name: 'One framework' });
	await field.pressSequentially('sve');
	await hydrate();
	await expect(field).toHaveValue('sve');
	await page.locator('[data-slot=combobox]', { has: field }).getByRole('button').click();
	await expect(
		page.locator('[data-slot=combobox-content][data-state=open]').getByRole('option')
	).toHaveText(['Svelte']);
});

test('a field focused before hydration filters the options as it is typed in', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'combobox');
	const field = page.getByRole('combobox', { name: 'One framework' });
	await field.focus();
	await hydrate();
	await page.keyboard.type('sve');
	await expect(
		page.locator('[data-slot=combobox-content][data-state=open]').getByRole('option')
	).toHaveText(['Svelte']);
});

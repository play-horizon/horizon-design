/**
 * Browser tests of `NumberInput`, on its docs page: a step button at its bound is dimmed, once
 * (a disabled field is dimmed as a whole, its buttons not again); the label keeps its line height
 * and sits 6 px above the field; the field is drawn with the field recipe, 26, 30 and 40 px high at
 * `sm`, `md` and `lg`; a hint sits under the field, the two fields with a hint line up, text typed before the page
 * hydrates survives hydration and reaches the bound value, and a step by touch is committed, the one
 * that reaches the bound (and turns the button off under the finger) included.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { expectFieldRecipe } from '../../../test/field.js';
import { openDocsPageBeforeHydration } from '../../../test/hydration.js';

test('a step button at its bound is dimmed, and not again in a disabled field', async ({
	page
}) => {
	await openDocsPage(page, 'number-input');
	const card = cardTitled(page, 'States');
	const atMaximum = card.locator('[data-slot=number-input]').nth(4);
	const increment = atMaximum.locator('[data-part=increment-trigger]');
	await expect(increment).toBeDisabled();
	expect(await styleOf(increment, 'opacity')).toBe('0.5');
	expect(await styleOf(atMaximum.locator('[data-part=decrement-trigger]'), 'opacity')).toBe('1');

	const disabled = card.locator('[data-slot=number-input]').nth(1);
	expect(await styleOf(disabled.locator('[data-part=control]'), 'opacity')).toBe('0.5');
	expect(await styleOf(disabled.locator('[data-part=increment-trigger]'), 'opacity')).toBe('1');
});

test('the label keeps its line height and sits 6 px above the field', async ({ page }) => {
	await openDocsPage(page, 'number-input');
	const field = cardTitled(page, 'States').locator('[data-slot=number-input]').first();
	const label = await boxOf(field.locator('[data-slot=number-input-label]'));
	// `text-sm`: 12.5 px at a line height of 1.45.
	expect(label.height).toBeCloseTo(18.125, 1);
	const control = await boxOf(field.locator('[data-part=control]'));
	expect(control.y - (label.y + label.height)).toBeCloseTo(6, 1);
});

test('the two fields with a hint line up', async ({ page }) => {
	await openDocsPage(page, 'number-input');
	const controls = cardTitled(page, 'Hint and formatting').locator('[data-part=control]');
	expect((await boxOf(controls.nth(1))).y).toBe((await boxOf(controls.nth(0))).y);
});

test('the field recipe, at every size', async ({ page }) => {
	await openDocsPage(page, 'number-input');
	const controls = cardTitled(page, 'Sizes').locator('[data-part=control]');
	for (const [index, height] of [26, 30, 40].entries()) {
		const control = controls.nth(index);
		expect((await boxOf(control)).height).toBe(height);
		await expectFieldRecipe(control, control.locator('input'));
	}
});

test('a hint sits under the field', async ({ page }) => {
	await openDocsPage(page, 'number-input');
	const field = cardTitled(page, 'Hint and formatting').locator('[data-slot=number-input]').first();
	const control = await boxOf(field.locator('[data-part=control]'));
	const hint = await boxOf(field.getByText('From 1 to 50 players.'));
	expect(hint.y).toBeCloseTo(control.y + control.height + 6, 1);
});

test('text typed before hydration survives it and reaches the bound value', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'number-input');
	const field = page.getByRole('spinbutton', { name: 'Players' });
	await field.fill('12');
	await hydrate();
	await expect(field).toHaveValue('12');
	await expect(page.getByText('Value: 12', { exact: true })).toBeVisible();
});

test('a field focused before hydration takes what is typed after it', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'number-input');
	const field = page.getByRole('spinbutton', { name: 'Players' });
	await field.focus();
	await hydrate();
	await page.keyboard.press('ControlOrMeta+A');
	await page.keyboard.type('12');
	await expect(page.getByText('Value: 12', { exact: true })).toBeVisible();
});

test.describe('by touch', () => {
	test.use({ hasTouch: true });

	test('a step is committed, up to the bound that turns its button off', async ({ page }) => {
		await openDocsPage(page, 'number-input');
		const field = page.getByRole('spinbutton', { name: 'Players' });
		// The playground's range is 1 to 50.
		await field.fill('48');
		const increase = page
			.locator('[data-slot=number-input]')
			.first()
			.locator('[data-part=increment-trigger]');
		await increase.tap();
		await expect(page.getByText('Committed: 49', { exact: true })).toBeVisible();
		await increase.tap();
		await expect(page.getByText('Committed: 50', { exact: true })).toBeVisible();
		await expect(increase).toBeDisabled();
	});
});

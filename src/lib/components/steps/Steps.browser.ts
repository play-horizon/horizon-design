/**
 * Browser tests of `Steps`, on its docs page: completed and current steps take the primary colour,
 * a phone still shows the current step's title and the others' as tooltips, with the keyboard
 * focus ring 2 px outside the trigger, a disabled trigger of a linear flow doesn't light up on
 * hover, back and next have Button's medium height and disabled opacity, and next keeps the focus
 * when it is pressed again once the flow is done.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, pointTo, styleOf } from '../../../test/browser.js';

test('completed and current steps take the primary colour', async ({ page }) => {
	await openDocsPage(page, 'steps');
	const completed = cardTitled(page, 'Completed');
	const primary = await styleOf(
		completed.locator('[data-slot=steps-next-trigger]'),
		'background-color'
	);
	const indicators = completed.locator('[data-slot=steps-indicator]');
	for (const index of [0, 1, 2]) {
		expect(await styleOf(indicators.nth(index), 'background-color')).toBe(primary);
	}
	const separators = completed.locator('[data-slot=steps-separator]');
	for (const index of [0, 1]) {
		expect(await styleOf(separators.nth(index), 'background-color')).toBe(primary);
	}

	const signUp = cardTitled(page, 'Sign-up');
	const current = signUp.locator('[data-slot=steps-indicator]').first();
	expect(await styleOf(current, 'border-top-color')).toBe(primary);
	expect(await styleOf(current, 'color')).toBe(primary);
	const next = signUp.locator('[data-slot=steps-indicator]').nth(1);
	expect(await styleOf(next, 'border-top-color')).not.toBe(primary);
	expect(
		await styleOf(signUp.locator('[data-slot=steps-separator]').first(), 'background-color')
	).not.toBe(primary);
});

test('a phone shows the current step title only', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openDocsPage(page, 'steps');
	const titles = cardTitled(page, 'Sign-up').locator('[data-slot=steps-trigger] > span');
	// `sr-only` leaves a 1 px box; a shown title is as wide as its text.
	expect((await boxOf(titles.nth(0))).width).toBeGreaterThan(20);
	expect((await boxOf(titles.nth(1))).width).toBe(1);
	expect((await boxOf(titles.nth(2))).width).toBe(1);
});

test("a linear flow's disabled triggers don't light up on hover", async ({ page }) => {
	await openDocsPage(page, 'steps');
	const triggers = cardTitled(page, 'Linear').locator('[data-slot=steps-trigger]');
	const muted = await styleOf(triggers.nth(1), 'color');
	await triggers.nth(1).hover();
	expect(await styleOf(triggers.nth(1), 'color')).toBe(muted);
	expect(await styleOf(triggers.nth(1), 'cursor')).toBe('not-allowed');
});

test('back and next are 30 px high and half opaque when disabled', async ({ page }) => {
	await openDocsPage(page, 'steps');
	const card = cardTitled(page, 'Sign-up');
	const back = card.locator('[data-slot=steps-previous-trigger]');
	const next = card.locator('[data-slot=steps-next-trigger]');
	expect((await boxOf(back)).height).toBe(30);
	expect((await boxOf(next)).height).toBe(30);
	expect(await styleOf(back, 'opacity')).toBe('0.5');
	expect(await styleOf(next, 'opacity')).toBe('1');
});

test('next keeps the focus, pressed again once the flow is done', async ({ page }) => {
	await openDocsPage(page, 'steps');
	const next = cardTitled(page, 'Sign-up').locator('[data-slot=steps-next-trigger]');
	const press = async () => {
		await pointTo(next);
		await page.mouse.down();
		await page.mouse.up();
	};
	for (let step = 1; step <= 3; step++) {
		await press();
		await expect(page.getByText(`Current step: ${step}`)).toBeVisible();
	}
	await expect(next).toHaveAttribute('aria-disabled', 'true');
	await press();
	await expect(next).toBeFocused();
	await expect(next).toHaveCSS('cursor', 'not-allowed');
});

test("a phone shows another step's title as its tooltip, the trigger ringed", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openDocsPage(page, 'steps');
	const card = cardTitled(page, 'Sign-up');
	const triggers = card.locator('[data-slot=steps-trigger]');
	await card.locator('[data-slot=card-title]').click();
	await page.keyboard.press('Tab');
	await expect(triggers.first()).toBeFocused();
	await page.keyboard.press('ArrowRight');
	await expect(triggers.nth(1)).toBeFocused();
	await expect(page.getByRole('tooltip', { name: 'Profile' })).toBeVisible();
	// The offset's 2 px band in the page's colour, then the 2 px ring around it: 4 px in all.
	const shadow = await styleOf(triggers.nth(1), 'box-shadow');
	expect(shadow).toContain('0px 0px 0px 2px');
	expect(shadow).toContain('0px 0px 0px 4px');
});

/**
 * Browser tests of `Popover`, on its docs page: a long title wraps with room between its lines,
 * clear of the close button, a 26 px square on its first line; the footer is the overlays' band;
 * it zooms in from its trigger; and opened with the keyboard, it focuses its first field, else
 * itself, never its close button.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { expectCloseOnTitle, expectFooterBand } from '../../../test/overlay.js';

test('the lines of a wrapped title don’t touch', async ({ page }) => {
	await openDocsPage(page, 'popover');
	await cardTitled(page, 'Variants').getByRole('button', { name: 'Long title' }).click();
	const panel = page.getByRole('dialog', { name: /^Layer size and position/ });
	await expect(panel).toBeVisible();
	const title = panel.locator('[data-slot=popover-title]');
	const fontSize = parseFloat(await styleOf(title, 'font-size'));
	const lineHeight = parseFloat(await styleOf(title, 'line-height'));
	// Wrapped onto two lines or more, each at least 1.3 times as tall as the text.
	expect((await boxOf(title)).height).toBeGreaterThanOrEqual(2 * lineHeight - 1);
	expect(lineHeight).toBeGreaterThanOrEqual(1.3 * fontSize);
});

test('a long title wraps clear of the close button, on its first line', async ({ page }) => {
	await openDocsPage(page, 'popover');
	await cardTitled(page, 'Variants').getByRole('button', { name: 'Long title' }).click();
	const panel = page.getByRole('dialog', { name: /^Layer size and position/ });
	const title = panel.locator('[data-slot=popover-title]');
	const close = panel.getByRole('button', { name: 'Close' });
	await expectCloseOnTitle(close, title);
	const titleBox = await boxOf(title);
	expect(titleBox.x + titleBox.width).toBeLessThanOrEqual((await boxOf(close)).x);
});

test('the footer is a band, and the panel grows from its trigger', async ({ page }) => {
	await openDocsPage(page, 'popover');
	const trigger = cardTitled(page, 'Variants').getByRole('button', { name: 'With a form' });
	await trigger.click();
	const panel = page.getByRole('dialog', { name: 'Layer size' });
	await expectFooterBand(page, panel.locator('[data-slot=popover-footer]'));
	// It grows from the middle of the trigger's edge, Ark's 8 px gap beyond its own: above its
	// bottom edge when placed below the trigger, below it when flipped above.
	const [width, height] = await panel.evaluate((element) => [
		(element as HTMLElement).offsetWidth,
		(element as HTMLElement).offsetHeight
	]);
	const placement = await panel.getAttribute('data-placement');
	const [originX, originY] = (await styleOf(panel, 'transform-origin')).split(' ').map(parseFloat);
	expect(originX).toBeCloseTo(width / 2, 0);
	expect(originY).toBeCloseTo(placement?.startsWith('top') ? height + 8 : -8, 0);
});

test('opened with the keyboard, it focuses its first field', async ({ page }) => {
	await openDocsPage(page, 'popover');
	await cardTitled(page, 'Variants').getByRole('button', { name: 'With a form' }).focus();
	await page.keyboard.press('Enter');
	const panel = page.getByRole('dialog', { name: 'Layer size' });
	await expect(panel.getByRole('textbox', { name: 'Width' })).toBeFocused();
});

test('opened with the keyboard and holding no field, it focuses itself, not its close button', async ({
	page
}) => {
	await openDocsPage(page, 'popover');
	await cardTitled(page, 'Variants').getByRole('button', { name: 'Filters' }).focus();
	await page.keyboard.press('Enter');
	const panel = page.getByRole('dialog', { name: 'Filters' });
	await expect(panel).toBeFocused();
	expect(await styleOf(panel, 'outline-style')).toBe('none');
	await expect(page.getByRole('tooltip', { name: 'Close the filters' })).toHaveCount(0);
});

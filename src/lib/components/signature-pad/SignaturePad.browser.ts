/**
 * Browser tests of `SignaturePad`, on its docs page: the clear button keeps its place while the
 * pad is empty, so the first stroke moves nothing, and keeps focus once it has cleared the pad, by
 * keyboard or by a double click; a click on the label focuses the pad without a focus ring, even right after keyboard
 * focus; and the label sits 6 px above the pad. Keyboard focus on the pad draws the field's ring
 * (its border primary, a 3 px halo), and the clear button is a 26 px `Button` with the controls'
 * focus ring.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boxOf, openDocsPage, pointTo, styleOf } from '../../../test/browser.js';
import { tokenColour } from '../../../test/token.js';

/** The playground's pad. */
function playgroundPad(page: Page): Locator {
	return page.locator('[data-testid=playground-example] [data-slot=signature-pad]');
}

/** Draws one stroke across the top left of `control`. */
async function drawStroke(page: Page, control: Locator): Promise<void> {
	const box = await boxOf(control);
	await page.mouse.move(box.x + 30, box.y + 30);
	await page.mouse.down();
	await page.mouse.move(box.x + 120, box.y + 80, { steps: 8 });
	await page.mouse.up();
}

test('the first stroke moves nothing, and clearing by keyboard keeps focus', async ({ page }) => {
	await openDocsPage(page, 'signature-pad');
	const pad = playgroundPad(page);
	const clear = pad.locator('[data-part=clear-trigger]');
	await expect(clear).toBeVisible();
	await expect(clear).toHaveAttribute('aria-disabled', 'true');
	const empty = await boxOf(pad);

	await drawStroke(page, pad.locator('[data-part=control]'));
	await expect(clear).not.toHaveAttribute('aria-disabled');
	expect((await boxOf(pad)).height).toBe(empty.height);

	await clear.focus();
	await page.keyboard.press('Enter');
	await expect(clear).toHaveAttribute('aria-disabled', 'true');
	await expect(clear).toBeFocused();
	expect((await boxOf(pad)).height).toBe(empty.height);
});

test('a double click on clear leaves it the focus', async ({ page }) => {
	await openDocsPage(page, 'signature-pad');
	const pad = playgroundPad(page);
	const clear = pad.locator('[data-part=clear-trigger]');
	await drawStroke(page, pad.locator('[data-part=control]'));
	await expect(clear).not.toHaveAttribute('aria-disabled');

	await pointTo(clear);
	await page.mouse.down();
	await page.mouse.up();
	await expect(clear).toHaveAttribute('aria-disabled', 'true');
	await page.mouse.down();
	await page.mouse.up();
	await expect(clear).toBeFocused();
	await expect(clear).toHaveCSS('cursor', 'not-allowed');
});

test('a click on the label focuses the pad without a focus ring', async ({ page }) => {
	await openDocsPage(page, 'signature-pad');
	const pad = playgroundPad(page);
	const control = pad.locator('[data-part=control]');
	// Keyboard focus first: Chrome then shows the ring on an element focused by a script.
	await control.focus();
	await page.keyboard.press('Shift+Tab');
	await pad.locator('[data-part=label]').click();
	await expect(control).toBeFocused();
	expect(await control.evaluate((element) => element.matches(':focus-visible'))).toBe(false);
	expect(await styleOf(control, 'outline-style')).toBe('none');
});

test('the label sits 6 px above the pad', async ({ page }) => {
	await openDocsPage(page, 'signature-pad');
	const pad = playgroundPad(page);
	const label = await boxOf(pad.locator('[data-part=label]'));
	const control = await boxOf(pad.locator('[data-part=control]'));
	expect(control.y - (label.y + label.height)).toBeCloseTo(6, 1);
});

test("keyboard focus draws the field's ring on the pad and the controls' on the button", async ({
	page
}) => {
	await openDocsPage(page, 'signature-pad');
	const pad = playgroundPad(page);
	const control = pad.locator('[data-part=control]');
	const clear = pad.locator('[data-part=clear-trigger]');
	const primary = await tokenColour(page, '--primary-strong');
	await control.focus();
	expect(await styleOf(control, 'border-top-color')).toBe(primary);
	expect(await styleOf(control, 'box-shadow')).toMatch(/ \/ 0\.2\) 0px 0px 0px 3px/);

	await page.keyboard.press('Tab');
	await expect(clear).toBeFocused();
	expect((await boxOf(clear)).height).toBe(26);
	// The offset's 2 px band in the page's colour, then the 2 px primary ring: 4 px in all.
	expect(await styleOf(clear, 'box-shadow')).toContain(`${primary} 0px 0px 0px 4px`);
});

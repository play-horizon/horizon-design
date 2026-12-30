/**
 * Browser tests of `CommandPalette`, on its docs page: a command run with a click gives the focus
 * back to the button that opened the palette without a focus ring, and one run with Enter with it;
 * the focused search field is marked by the primary line under it; and the palette is drawn as the
 * other overlays are (their scrim, 30 px rows, disabled commands at 0.5).
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boxOf, isNear, openDocsPage, pixelAt, styleOf, tokenRgb } from '../../../test/browser.js';

/** The playground's "Open the palette" button. */
function opener(page: Page): Locator {
	return page.getByRole('button', { name: 'Open the palette' });
}

/** Whether `locator` has the focus, and whether it shows the focus ring. */
function focusOf(locator: Locator): Promise<{ focused: boolean; ring: boolean }> {
	return locator.evaluate((element) => ({
		focused: document.activeElement === element,
		ring: element.matches(':focus-visible')
	}));
}

/** Opens the playground's palette with a click and waits for it. */
async function openPalette(page: Page): Promise<Locator> {
	await opener(page).click();
	const palette = page.getByRole('dialog', { name: 'Commands' });
	await expect(palette).toBeVisible();
	return palette;
}

test('a command run with a click gives the focus back without a ring', async ({ page }) => {
	await openDocsPage(page, 'command-palette');
	const palette = await openPalette(page);
	await palette.getByRole('option', { name: /Focus console/ }).click();
	await expect(palette).toBeHidden();
	await expect.poll(() => focusOf(opener(page))).toEqual({ focused: true, ring: false });
});

test('a command run with Enter gives the focus back with the ring', async ({ page }) => {
	await openDocsPage(page, 'command-palette');
	const palette = await openPalette(page);
	await page.keyboard.press('Enter');
	await expect(palette).toBeHidden();
	await expect.poll(() => focusOf(opener(page))).toEqual({ focused: true, ring: true });
});

test('the focused search field has the primary line under it', async ({ page }) => {
	await openDocsPage(page, 'command-palette');
	const palette = await openPalette(page);
	await expect(palette.getByRole('combobox', { name: 'Commands' })).toBeFocused();
	const line = palette.locator('[data-slot=command-palette-search-line]');
	// A 1 px line scaled to 2 px: its middle row of pixels is painted in the primary colour.
	expect(await styleOf(line, 'scale')).toBe('1 2');
	const box = await boxOf(line);
	const painted = await pixelAt(page, box.x + box.width / 2, box.y + box.height / 2);
	expect(isNear(painted, await tokenRgb(page, '--primary-strong'))).toBe(true);
});

test('its scrim, rows and disabled commands are the other overlays’', async ({ page }) => {
	await openDocsPage(page, 'command-palette');
	const palette = await openPalette(page);
	const scrim = await page.evaluate(() => {
		const probe = document.createElement('div');
		probe.className = 'bg-scrim';
		document.body.append(probe);
		const colour = getComputedStyle(probe).backgroundColor;
		probe.remove();
		return colour;
	});
	expect(await styleOf(page.locator('[data-part=backdrop]'), 'background-color')).toBe(scrim);
	const first = palette.getByRole('option').first();
	expect((await boxOf(first)).height).toBe(30);
	const stop = palette.getByRole('option', { name: /Stop play-test/ });
	expect(await styleOf(stop, 'opacity')).toBe('0.5');
});

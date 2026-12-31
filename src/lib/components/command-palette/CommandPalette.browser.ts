/**
 * Browser tests of `CommandPalette`, on its docs page: a command run with a click gives the focus
 * back to the button that opened the palette without a focus ring, and one run with Enter with it;
 * the line under the search field stays neutral and the highlighted command has a fill and no ring;
 * and the palette is drawn as the other overlays are (their scrim, 30 px rows, disabled commands at 0.5).
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boxOf, openDocsPage, restingBoxOf, styleOf } from '../../../test/browser.js';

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

/** The colour the class `fill` fills an element with, on the page. */
function fillOf(page: Page, fill: string): Promise<string> {
	return page.evaluate((className) => {
		const probe = document.createElement('div');
		probe.className = className;
		document.body.append(probe);
		const colour = getComputedStyle(probe).backgroundColor;
		probe.remove();
		return colour;
	}, fill);
}

/** Opens the playground's palette with a click and waits until it rests: it zooms in as it opens. */
async function openPalette(page: Page): Promise<Locator> {
	await opener(page).click();
	const palette = page.getByRole('dialog', { name: 'Commands' });
	await expect(palette).toBeVisible();
	await restingBoxOf(palette);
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

test('the line under the field is neutral, and the highlighted command has no ring', async ({
	page
}) => {
	await openDocsPage(page, 'command-palette');
	const palette = await openPalette(page);
	await expect(palette.getByRole('combobox', { name: 'Commands' })).toBeFocused();
	const line = palette.locator('[data-slot=command-palette-search-line]');
	expect((await boxOf(line)).height).toBe(1);
	expect(await styleOf(line, 'background-color')).toBe(await fillOf(page, 'bg-border'));
	await page.keyboard.press('ArrowDown');
	const highlighted = palette.locator('[role=option][data-highlighted]');
	await expect(highlighted).toHaveCount(1);
	expect(await styleOf(highlighted, 'box-shadow')).toBe('none');
	expect(await styleOf(highlighted, 'background-color')).not.toBe('rgba(0, 0, 0, 0)');
});

test('its scrim, rows and disabled commands are the other overlays’', async ({ page }) => {
	await openDocsPage(page, 'command-palette');
	const palette = await openPalette(page);
	expect(await styleOf(page.locator('[data-part=backdrop]'), 'background-color')).toBe(
		await fillOf(page, 'bg-scrim')
	);
	const first = palette.getByRole('option').first();
	expect((await boxOf(first)).height).toBe(30);
	const stop = palette.getByRole('option', { name: /Stop play-test/ });
	expect(await styleOf(stop, 'opacity')).toBe('0.5');
});

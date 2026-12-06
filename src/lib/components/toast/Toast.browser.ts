/**
 * Browser tests of `Toast` and `Toaster`, on the Toast docs page: a toast fits a narrow window,
 * its title has normal letter spacing and line height, its close button, the overlays' 26 px one on
 * the title's line, shows in the muted text colour at full opacity while the toast is hovered or
 * holds the keyboard's focus, and always on a touch screen.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { cardTitled, openDocsPage, styleOf, restingBoxOf } from '../../../test/browser.js';
import { expectCloseOnTitle } from '../../../test/overlay.js';

/** Shows the "Until closed" card's toast, which never times out, and waits for it. */
async function showLastingToast(page: Page): Promise<Locator> {
	await openDocsPage(page, 'toast');
	await cardTitled(page, 'Until closed')
		.getByRole('button', { name: 'Show a lasting toast' })
		.click();
	const toast = page.locator('[data-slot=toast]', { hasText: 'Connection lost' });
	await expect(toast).toBeVisible();
	return toast;
}

test('a toast fits a narrow window', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	const toast = await showLastingToast(page);
	const box = await restingBoxOf(toast);
	expect(box.x).toBeGreaterThanOrEqual(0);
	expect(box.x + box.width).toBeLessThanOrEqual(390);
});

test('its title has normal letter spacing and line height', async ({ page }) => {
	const toast = await showLastingToast(page);
	const title = toast.getByText('Connection lost');
	expect(await styleOf(title, 'letter-spacing')).toBe('normal');
	// `text-sm`: 12.5 px at a line height of 1.45, so wrapped lines don't touch.
	expect(await styleOf(title, 'line-height')).toBe('18.125px');
});

test('hovered, its close button shows at full opacity in the muted colour', async ({ page }) => {
	const toast = await showLastingToast(page);
	const close = toast.getByRole('button', { name: 'Close' });
	expect(await styleOf(close, 'opacity')).toBe('0');
	await toast.hover();
	await expect.poll(() => styleOf(close, 'opacity')).toBe('1');
	const muted = await styleOf(
		toast.getByText('Your changes are kept until it comes back.'),
		'color'
	);
	expect(await styleOf(close, 'color')).toBe(muted);
	await expectCloseOnTitle(close, toast.getByText('Connection lost'));
});

test("its close button shows while it has the keyboard's focus", async ({ page }) => {
	const toast = await showLastingToast(page);
	const close = toast.getByRole('button', { name: 'Close' });
	expect(await styleOf(close, 'opacity')).toBe('0');
	await page.keyboard.press('Shift');
	await close.focus();
	expect(await close.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
	expect(await styleOf(close, 'opacity')).toBe('1');
});

test.describe('on a touch screen', () => {
	test.use({ hasTouch: true, isMobile: true });

	test('its close button always shows', async ({ page }) => {
		const toast = await showLastingToast(page);
		expect(await styleOf(toast.getByRole('button', { name: 'Close' }), 'opacity')).toBe('1');
	});
});

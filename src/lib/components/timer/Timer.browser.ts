/**
 * Browser tests of `Timer`, on its docs page: Enter and Space on its first button start, pause
 * and resume it without the focus leaving the button, and its buttons have the control scale's
 * md size.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, openDocsPage } from '../../../test/browser.js';

test('the keyboard starts, pauses and resumes it, the focus staying on the button', async ({
	page
}) => {
	await openDocsPage(page, 'timer');
	const example = page.getByTestId('playground-example');
	await example.getByRole('button', { name: 'Start' }).focus();
	const focusedName = () =>
		page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? null);

	await page.keyboard.press('Enter');
	await expect.poll(focusedName).toBe('Pause');
	await page.keyboard.press('Space');
	await expect.poll(focusedName).toBe('Resume');
	await page.keyboard.press('Enter');
	await expect.poll(focusedName).toBe('Pause');

	await page.keyboard.press('Tab');
	await expect.poll(focusedName).toBe('Reset');
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Enter');
	await page.keyboard.press('Tab');
	await page.keyboard.press('Enter');
	// Reset from paused brings back the start button; the focus stays on Reset.
	await expect(example.getByRole('button', { name: 'Start' })).toBeVisible();
	await expect.poll(focusedName).toBe('Reset');
});

test('its buttons are 30 px squares, the md control size', async ({ page }) => {
	await openDocsPage(page, 'timer');
	const example = page.getByTestId('playground-example');
	for (const name of ['Start', 'Reset']) {
		const box = await boxOf(example.getByRole('button', { name }));
		expect(box.width, name).toBe(30);
		expect(box.height, name).toBe(30);
	}
});

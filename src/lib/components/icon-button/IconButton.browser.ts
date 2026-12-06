/**
 * Browser tests of `IconButton`, on its docs page: a disabled icon button is dimmed by half and
 * shows the not-allowed pointer, its hover and press leave it unchanged, and its tooltip still
 * shows under the pointer.
 * @module
 */
import { expect, test } from '@playwright/test';
import { cardTitled, openDocsPage, styleOf, pointTo } from '../../../test/browser.js';

test('a disabled icon button shows its tooltip, and no hover or press', async ({ page }) => {
	await openDocsPage(page, 'icon-button');
	// A press would shrink an enabled button.
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	for (const name of ['Delete', 'Settings']) {
		const button = cardTitled(page, 'Disabled').getByRole('button', { name });
		await page.mouse.move(0, 0);
		await expect(page.getByRole('tooltip')).toHaveCount(0);
		expect(await styleOf(button, 'opacity'), name).toBe('0.5');
		const rest = await styleOf(button, 'background-color');

		await pointTo(button);
		await expect(page.getByRole('tooltip', { name })).toBeVisible();
		expect(await styleOf(button, 'cursor'), name).toBe('not-allowed');
		expect(await styleOf(button, 'background-color'), name).toBe(rest);
		await page.mouse.down();
		expect(await styleOf(button, 'scale'), name).toBe('1');
		await page.mouse.up();
	}
});

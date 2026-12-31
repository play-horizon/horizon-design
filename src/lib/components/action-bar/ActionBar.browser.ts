/**
 * Browser tests of `ActionBar`, on its docs page: fixed to a phone-wide window, the bar keeps 1 rem
 * from both sides and 1.5 rem from the bottom, a long selection text is cut short on one line, the
 * bar is a toolbar named by its label, and an action CSS hides gives its Tab stop to the next one.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, openDocsPage } from '../../../test/browser.js';

test('on a phone, the fixed bar stays inside the window', async ({ page }) => {
	await openDocsPage(page, 'action-bar');
	await page.setViewportSize({ width: 390, height: 844 });
	await page.getByText('labels', { exact: true }).click();
	await page.getByText('fixed', { exact: true }).click();
	const selection = 'Sky Racer, Lparkour, Castle Siege and 12 more games selected';
	await page.getByRole('textbox', { name: 'selection' }).fill(selection);

	const bar = page.getByRole('toolbar', { name: 'Selection actions' });
	const box = await boxOf(bar);
	// 1 rem (16 px) from each side of the 390 px window, 1.5 rem (24 px) above its bottom.
	expect(box.x).toBeGreaterThanOrEqual(16);
	expect(box.x + box.width).toBeLessThanOrEqual(390 - 16);
	expect(box.y + box.height).toBe(844 - 24);

	const text = bar.getByText(selection);
	const fits = await text.evaluate((element) => element.scrollWidth <= element.clientWidth);
	expect(fits).toBe(false);
	const lineHeight = Number.parseFloat(
		await text.evaluate((element) => getComputedStyle(element).lineHeight)
	);
	expect((await boxOf(text)).height).toBeLessThanOrEqual(lineHeight);
	for (const name of ['Archive', 'Duplicate', 'Delete']) {
		const action = await boxOf(bar.getByRole('button', { name }));
		expect(action.x + action.width, name).toBeLessThanOrEqual(box.x + box.width);
	}
});

test('an action CSS hides gives its Tab stop to the next one, and takes it back once shown', async ({
	page
}) => {
	await openDocsPage(page, 'action-bar');
	const bar = page.getByRole('toolbar', { name: 'Game actions', exact: true });
	// Found by its label rather than its role, which a hidden button loses.
	const archive = bar.locator('[aria-label="Archive"]');
	const duplicate = bar.getByRole('button', { name: 'Duplicate' });
	await expect(archive).toHaveAttribute('tabindex', '0');
	await expect(duplicate).toHaveAttribute('tabindex', '-1');

	await archive.evaluate((element) => (element.style.display = 'none'));
	await expect(duplicate).toHaveAttribute('tabindex', '0');

	await archive.evaluate((element) => (element.style.display = ''));
	await expect(archive).toHaveAttribute('tabindex', '-1');
	await expect(duplicate).toHaveAttribute('tabindex', '0');
});

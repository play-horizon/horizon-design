/**
 * Browser tests of `Kbd`, on its docs page: the command key is as high as its neighbours and on
 * their baseline, as Ctrl and as ⌘.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage } from '../../../test/browser.js';

/** Expects the "Shortcuts" card's command key to line up with the `K` next to it. */
async function expectLinedUp(page: Page, platform: string): Promise<void> {
	await openDocsPage(page, 'kbd');
	const row = cardTitled(page, 'Shortcuts')
		.locator('div', { has: page.getByText('K', { exact: true }) })
		.first();
	const keys = row.locator('[data-slot=kbd]');
	await expect(keys.first()).toHaveAttribute('data-platform', platform);
	const command = await boxOf(keys.nth(0));
	const letter = await boxOf(keys.nth(1));
	expect(command.height).toBe(letter.height);
	expect(command.y).toBe(letter.y);
}

test('the command key lines up with its neighbours, as Ctrl', async ({ page }) => {
	await expectLinedUp(page, 'other');
});

test.describe('on an Apple platform', () => {
	test.use({
		userAgent:
			'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
	});

	test('the command key lines up with its neighbours, as ⌘', async ({ page }) => {
		await expectLinedUp(page, 'apple');
	});
});

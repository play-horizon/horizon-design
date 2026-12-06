/**
 * Browser tests of `NotificationCenter`, on its docs page: once "mark all as read" goes, the
 * heading has the focus it had, and only a notification that leads somewhere is tinted on hover.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { openDocsPage, styleOf } from '../../../test/browser.js';

/** The "Inbox" centre of the docs page. */
function inbox(page: Page): Locator {
	return page.getByRole('region', { name: 'Inbox', exact: true });
}

test('marking all read with the keyboard leaves the focus on the heading', async ({ page }) => {
	await openDocsPage(page, 'notification-center');
	const button = inbox(page).getByRole('button', { name: 'Mark all as read' });
	await button.focus();
	await page.keyboard.press('Enter');
	await expect(button).toHaveCount(0);
	await expect(inbox(page).locator('header h2')).toBeFocused();
});

test('only a notification with a link is tinted on hover', async ({ page }) => {
	await openDocsPage(page, 'notification-center');
	const plain = inbox(page).getByRole('listitem').filter({ hasText: 'Lab Rats' });
	const rest = await styleOf(plain, 'background-color');
	await plain.hover();
	expect(await styleOf(plain, 'background-color')).toBe(rest);

	const linked = inbox(page).getByRole('listitem').filter({ hasText: 'Harbor Tycoon' });
	const linkedRest = await styleOf(linked, 'background-color');
	await linked.hover();
	await expect.poll(() => styleOf(linked, 'background-color')).not.toBe(linkedRest);
});

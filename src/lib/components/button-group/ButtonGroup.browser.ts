/**
 * Browser tests of `ButtonGroup`, on its docs page: a column gives its buttons one width whatever
 * their labels, and a focused button's ring isn't hidden under the next button.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage } from '../../../test/browser.js';

test('a column gives every button the width of the widest', async ({ page }) => {
	await openDocsPage(page, 'button-group');
	const column = cardTitled(page, 'Variants').getByRole('group', { name: 'Clipboard, stacked' });
	const group = await boxOf(column);
	const widths = await Promise.all(
		['Cut', 'Copy', 'Paste'].map(async (name) => {
			const button = column.getByRole('button', { name, exact: true });
			// The label's own width: the widest label sets the column's width.
			const label = await button.evaluate((element) => {
				const range = document.createRange();
				range.selectNodeContents(element);
				return range.getBoundingClientRect().width;
			});
			return { label, button: (await boxOf(button)).width };
		})
	);
	expect(widths[0].label).toBeLessThan(widths[2].label);
	for (const { button } of widths) expect(button).toBe(group.width);
});

test("a focused button's ring shows over the next button", async ({ page }) => {
	await openDocsPage(page, 'button-group');
	const row = cardTitled(page, 'Variants').getByRole('group', { name: 'Clipboard', exact: true });
	const first = row.getByRole('button', { name: 'Cut' });
	const box = await boxOf(first);
	// Two pixels of the next button, just right of the focused one, where its ring lies.
	const clip = { x: box.x + box.width, y: box.y + box.height / 2 - 2, width: 2, height: 4 };
	const unfocused = await page.screenshot({ clip });

	await first.focus();
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Tab');
	await expect(first).toBeFocused();
	expect(await first.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
	expect((await page.screenshot({ clip })).equals(unfocused)).toBe(false);
});

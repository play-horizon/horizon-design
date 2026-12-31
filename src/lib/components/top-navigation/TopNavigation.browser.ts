/**
 * Browser tests of `TopNavigation`, on its docs page: in a narrow container the bar scrolls inside
 * it with the current page's item whole in view, a focused item comes into view, and each item is
 * readable over a picture in both themes.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test('short of room, the bar scrolls inside its container to the current item', async ({
	page
}) => {
	await openDocsPage(page, 'top-navigation');
	const container = page.getByTestId('narrow');
	const bar = container.getByRole('navigation');
	const outer = await boxOf(container);
	const box = await boxOf(bar);
	expect(box.x).toBeGreaterThanOrEqual(outer.x);
	expect(box.x + box.width).toBeLessThanOrEqual(outer.x + outer.width);

	const inView = async (name: string) => {
		const item = await boxOf(bar.getByRole('link', { name }));
		return item.x >= box.x && item.x + item.width <= box.x + box.width;
	};
	expect(await inView('My creations')).toBe(true);
	expect(await inView('Home')).toBe(false);
	await bar.getByRole('link', { name: 'Home' }).focus();
	expect(await inView('Home')).toBe(true);
});

for (const theme of ['dark', 'light'] as const) {
	test(`the current item stands out by its fill, ${theme}`, async ({ page }) => {
		await openDocsPage(page, 'top-navigation', theme);
		const bar = cardTitled(page, 'Over a picture').getByRole('navigation');
		const background = (name: string) =>
			bar
				.getByRole('link', { name })
				.evaluate((element) => getComputedStyle(element).backgroundColor);
		expect(await background('Home')).not.toBe(await background('Discover'));
		// A pill: 48 px high, its corners rounded by half of that at least.
		expect(parseFloat(await styleOf(bar, 'border-top-left-radius'))).toBeGreaterThanOrEqual(24);
	});
}

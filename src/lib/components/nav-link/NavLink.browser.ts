/**
 * Browser tests of `NavLink`, on its docs page, in both themes: the current page's link is drawn
 * in the primary tint with primary text, the others in no fill with the secondary text colour,
 * each readable (4.5:1); a link focused from the keyboard draws the control focus ring; a link's
 * width doesn't change as it becomes the current one.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	contrastOf,
	focusRingOf,
	openDocsPage,
	styleOf
} from '../../../test/browser.js';
import { tokenColour } from '../../../test/token.js';

for (const theme of ['dark', 'light'] as const) {
	test(`the current link is tinted, the others plain, all readable (${theme})`, async ({
		page
	}) => {
		await openDocsPage(page, 'nav-link', theme);
		const bar = cardTitled(page, "A header's navigation").getByRole('navigation');
		const current = bar.getByRole('link', { name: 'Games' });
		const other = bar.getByRole('link', { name: 'Home' });
		await expect(current).toHaveAttribute('aria-current', 'page');
		expect(await styleOf(current, 'background-color')).toBe(
			await tokenColour(page, '--primary-subtle')
		);
		expect(await styleOf(current, 'color')).toBe(await tokenColour(page, '--primary-strong'));
		expect(await styleOf(other, 'background-color')).toBe('rgba(0, 0, 0, 0)');
		expect(await styleOf(other, 'color')).toBe(await tokenColour(page, '--fg-2'));
		for (const link of [current, other]) expect(await contrastOf(link)).toBeGreaterThanOrEqual(4.5);
	});

	test(`a link focused from the keyboard draws the control ring (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'nav-link', theme);
		const link = cardTitled(page, "A header's navigation").getByRole('link', { name: 'Home' });
		await page.keyboard.press('Shift');
		await link.focus();
		expect(await link.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
		expect(await focusRingOf(link)).toBe('control');
	});
}

test('a link keeps its width as it becomes the current one', async ({ page }) => {
	await openDocsPage(page, 'nav-link');
	const home = cardTitled(page, "A header's navigation").getByRole('link', { name: 'Home' });
	const before = await boxOf(home);
	await home.click();
	await expect(home).toHaveAttribute('aria-current', 'page');
	expect((await boxOf(home)).width).toBe(before.width);
});

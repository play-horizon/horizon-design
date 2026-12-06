/**
 * Browser tests of `Progress`, on its docs page: the track shows on a card in both themes, and a
 * value over `max` fills the track and no more.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf, type Theme } from '../../../test/browser.js';

for (const theme of ['dark', 'light'] satisfies Theme[]) {
	test(`the track differs from the card it sits on, ${theme}`, async ({ page }) => {
		await openDocsPage(page, 'progress', theme);
		const card = cardTitled(page, 'Labels and values');
		const track = card.locator('[data-part=track]').first();
		expect(await styleOf(track, 'background-color')).not.toBe(
			await styleOf(card, 'background-color')
		);
	});
}

test('a value over max fills the track and no more', async ({ page }) => {
	await openDocsPage(page, 'progress');
	await page
		.getByRole('group', { name: 'Playground controls' })
		.getByRole('spinbutton', { name: 'value', exact: true })
		.fill('150');
	const example = page.locator('[data-slot=progress]').first();
	await expect(example.locator('[data-slot=progress-value]')).toHaveText('100%');
	const track = await boxOf(example.locator('[data-part=track]'));
	const range = await boxOf(example.locator('[data-part=range]'));
	expect(range.width).toBe(track.width);
});

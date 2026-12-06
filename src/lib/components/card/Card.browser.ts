/**
 * Browser tests of `Card`, on its docs page: a card with only a header pads the header's bottom
 * as its top, and the playground's content switch removes the content.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test('a header alone keeps its bottom padding', async ({ page }) => {
	await openDocsPage(page, 'card');
	const card = cardTitled(page, 'Header only');
	const header = card.locator('[data-slot=card-header]');
	// pt-3.5 and pb-3.5: 0.875rem of 16 px.
	expect(await styleOf(header, 'padding-top')).toBe('14px');
	expect(await styleOf(header, 'padding-bottom')).toBe('14px');
	// The card is its header and its 1 px border, top and bottom.
	const cardBox = await boxOf(card);
	const headerBox = await boxOf(header);
	expect(cardBox.height).toBeCloseTo(headerBox.height + 2, 1);
});

test("the playground's content switch removes the content", async ({ page }) => {
	await openDocsPage(page, 'card');
	const example = page.getByTestId('playground-example');
	await expect(example.locator('[data-slot=card-content]')).toHaveCount(1);
	// The switch's input is covered by its drawn track, which takes the click in a person's hands.
	await page.getByRole('switch', { name: 'content', exact: true }).click({ force: true });
	await expect(example.locator('[data-slot=card-content]')).toHaveCount(0);
});

/**
 * Browser tests of `GameCard`, on its docs page: a long name truncates inside a card that keeps
 * its width, in both variants, the keyboard focus ring of a `feature` card is drawn around it
 * (its art clips itself, not the ring), and a `feature` card that leads somewhere lifts 2 px under
 * the pointer.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	focusRingOf,
	isNear,
	openDocsPage,
	pixelAt,
	styleOf,
	tokenRgb
} from '../../../test/browser.js';

test('a long name truncates, and the card keeps the width of its cell', async ({ page }) => {
	await openDocsPage(page, 'game-card');
	const row = page.getByTestId('long-names');
	const rowBox = await boxOf(row);
	// A 3-column grid with 16 px gaps: a cell is (width - 32) / 3, the feature card spans two and a gap.
	const cell = (rowBox.width - 32) / 3;
	for (const [variant, width] of [
		['default', cell],
		['feature', 2 * cell + 16]
	] as const) {
		const card = row.locator(`[data-slot=game-card][data-variant=${variant}]`);
		const cardBox = await boxOf(card);
		expect(cardBox.width, variant).toBeCloseTo(width, 0);
		const art = await boxOf(card.locator('[data-slot=game-card-art]'));
		expect(art.width, variant).toBeCloseTo(width, 0);
		const name = card.getByRole('button', { name: /^The extraordinarily long adventure/ });
		const nameBox = await boxOf(name);
		expect(nameBox.x + nameBox.width, variant).toBeLessThanOrEqual(cardBox.x + cardBox.width);
		const truncated = await name.evaluate((element) => element.scrollWidth > element.clientWidth);
		expect(truncated, variant).toBe(true);
	}
});

for (const theme of ['dark', 'light'] as const) {
	test(`a feature card's focus ring is drawn around it (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'game-card', theme);
		const card = page.getByTestId('long-names').locator('[data-variant=feature]');
		const name = card.getByRole('button', { name: /^The extraordinarily long adventure/ });
		await name.focus();
		expect(await name.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
		expect(await focusRingOf(name, '::after')).toBe('control');
		const box = await boxOf(card);
		const primary = await tokenRgb(page, '--primary');
		// The ring is 2 px wide, 2 px off the card: it covers 2 to 4 px outside each edge, so the
		// pixel 3 px out is the ring's whatever the card's subpixel position.
		const middle = box.x + box.width / 2;
		expect(isNear(await pixelAt(page, middle, box.y - 3), primary)).toBe(true);
		expect(isNear(await pixelAt(page, middle, box.y + box.height + 3), primary)).toBe(true);
		expect(isNear(await pixelAt(page, box.x - 3, box.y + box.height / 2), primary)).toBe(true);
	});
}

test('a feature card lifts 2 px under the pointer', async ({ page }) => {
	await openDocsPage(page, 'game-card');
	const card = page.getByTestId('long-names').locator('[data-variant=feature]');
	expect(await styleOf(card, 'translate')).toBe('none');
	await card.hover();
	await expect.poll(() => styleOf(card, 'translate')).toBe('0px -2px');
});

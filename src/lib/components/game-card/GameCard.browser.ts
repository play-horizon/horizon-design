/**
 * Browser tests of `GameCard`, on its docs page: a long name truncates inside a card that keeps
 * its width, in both variants, the icon in place of a missing thumbnail is centred in the art, the keyboard focus ring of a `feature` card is drawn around it
 * (its art clips itself, not the ring), and a card that leads somewhere lifts its art (the whole
 * card, for `feature`) 2 px under the pointer and under the keyboard's focus alike.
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

test('the icon in place of a missing thumbnail is centred in the art', async ({ page }) => {
	await openDocsPage(page, 'game-card');
	const cards = page.locator('[data-slot=game-card]').filter({ hasText: 'Rooftop trials' });
	await expect(cards).toHaveCount(2);
	for (const card of await cards.all()) {
		const art = await boxOf(card.locator('[data-slot=game-card-art]'));
		const icon = await boxOf(card.locator('[data-slot=game-card-art] > svg'));
		expect(icon.width).toBe(32);
		expect(icon.x + icon.width / 2).toBeCloseTo(art.x + art.width / 2, 0);
		expect(icon.y + icon.height / 2).toBeCloseTo(art.y + art.height / 2, 0);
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

for (const variant of ['default', 'feature'] as const) {
	test(`a ${variant} card lifts 2 px under the pointer and the keyboard's focus`, async ({
		page
	}) => {
		await openDocsPage(page, 'game-card');
		const card = page.getByTestId('long-names').locator(`[data-variant=${variant}]`);
		const lifted = variant === 'feature' ? card : card.locator('[data-slot=game-card-art]');
		const name = card.getByRole('button', { name: /^The extraordinarily long adventure/ });
		expect(await styleOf(lifted, 'translate')).toBe('none');
		await card.hover();
		await expect.poll(() => styleOf(lifted, 'translate')).toBe('0px -2px');
		await page.mouse.move(0, 0);
		await expect.poll(() => styleOf(lifted, 'translate')).toBe('none');
		await page.keyboard.press('Shift');
		await name.focus();
		expect(await name.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
		expect(await styleOf(lifted, 'translate')).toBe('0px -2px');
	});
}

/**
 * Browser tests of `GameCard`, on its docs page: a long name truncates inside a card that keeps
 * its width, in both variants, the icon in place of a missing thumbnail is centred in the art, the keyboard focus ring of a `feature` card is drawn around it
 * (its art clips itself, not the ring), the ring of a default card keeps its gap, and a card that leads somewhere lifts its art (the whole
 * card, for `feature`) 2 px under the pointer and under the keyboard's focus alike. A click on the
 * text, the count or an avatar drawn on a card opens it, and one on a link or a button there doesn't.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
	boxOf,
	focusRingOf,
	isNear,
	openDocsPage,
	pixelAt,
	pointTo,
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
		const primary = await tokenRgb(page, '--primary-strong');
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

/** Clicks at the element's centre, whatever is on top there, as a hand does. */
async function clickAt(page: Page, locator: Locator) {
	await pointTo(locator);
	await page.mouse.down();
	await page.mouse.up();
}

test('what is drawn on a default card opens it, but its link and its buttons', async ({ page }) => {
	await openDocsPage(page, 'game-card');
	const card = page.getByTestId('controls').locator('[data-variant=default]');
	const opened = page.getByTestId('opened');
	const invite = card.getByRole('button', { name: 'Invite' });
	const text = card.getByText('fighting · action');
	const avatar = card.locator('[data-slot=avatar-stack-item]');
	expect(await text.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
	expect(await styleOf(text, 'text-overflow')).toBe('ellipsis');
	for (const mark of [text, card.locator('[data-slot=player-count]'), avatar]) {
		await clickAt(page, invite);
		await expect(opened).toHaveText('Opened the invitation');
		await clickAt(page, mark);
		await expect(opened).toHaveText('Opened the arena');
	}

	await clickAt(page, invite);
	await clickAt(page, card.getByRole('button', { name: 'Report' }));
	await clickAt(page, card.getByRole('link', { name: 'Studio' }));
	await expect(page).toHaveURL(/#top$/);
	await expect(opened).toHaveText('Opened the invitation');
});

test("an avatar's tooltip still shows on a card", async ({ page }) => {
	await openDocsPage(page, 'game-card');
	await pointTo(page.getByTestId('controls').locator('[data-slot=avatar-stack-item]'));
	await expect(page.locator('[data-scope=tooltip][data-part=content]')).toBeVisible();
});

test('the meta line of a feature card opens it, but its link', async ({ page }) => {
	await openDocsPage(page, 'game-card');
	const card = page.getByTestId('controls').locator('[data-variant=feature]');
	const opened = page.getByTestId('opened');
	await clickAt(page, card.getByRole('link', { name: 'Studio' }));
	await expect(page).toHaveURL(/#top$/);
	await expect(opened).toHaveText('Choose a card.');
	// Over "racing", at the line's start.
	const placed = await boxOf(card.locator('[data-slot=game-card-meta]'));
	await page.mouse.click(placed.x + 8, placed.y + placed.height / 2);
	await expect(opened).toHaveText('Opened the race');
});

test('the focus ring of a default card keeps its gap over the lifted art', async ({ page }) => {
	await openDocsPage(page, 'game-card');
	const card = page.getByTestId('long-names').locator('[data-variant=default]');
	await page.keyboard.press('Shift');
	await card.getByRole('button').focus();
	const art = card.locator('[data-slot=game-card-art]');
	await expect.poll(() => styleOf(art, 'translate')).toBe('0px -2px');
	const box = await boxOf(card);
	const middle = box.x + box.width / 2;
	// 2 px of the page's colour around the card, then the ring's 2 px.
	const background = await tokenRgb(page, '--background');
	expect(isNear(await pixelAt(page, middle, box.y - 1), background)).toBe(true);
	const primary = await tokenRgb(page, '--primary-strong');
	expect(isNear(await pixelAt(page, middle, box.y - 3), primary)).toBe(true);
});

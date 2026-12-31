/**
 * Browser tests of `GameCard`, on its docs page: a long name truncates inside a card that keeps its
 * width, with or without an icon and a button; the caption is readable over a white picture; the
 * icon in place of a missing thumbnail is centred; the keyboard's focus ring is drawn around the card,
 * and outside the ring of the current one, and both show over any picture; a card that leads somewhere
 * lifts 2 px under the pointer and under the keyboard's focus alike. A click on the text, the count or
 * an avatar drawn on a card opens it, and one on a link or a button there doesn't.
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

/** The two cards with a long name: a narrow one, and a wide one with an icon and a button. */
const longNamed = (page: Page) => page.getByTestId('long-names').locator('[data-slot=game-card]');
const longName = /^The extraordinarily long adventure/;

test('a long name truncates, and the card keeps the width of its cell', async ({ page }) => {
	await openDocsPage(page, 'game-card');
	const rowBox = await boxOf(page.getByTestId('long-names'));
	// A 3-column grid with 16 px gaps: a cell is (width - 32) / 3, the wide card spans two and a gap.
	const cell = (rowBox.width - 32) / 3;
	for (const [index, width] of [cell, 2 * cell + 16].entries()) {
		const card = longNamed(page).nth(index);
		const cardBox = await boxOf(card);
		expect(cardBox.width).toBeCloseTo(width, 0);
		expect(cardBox.height).toBeCloseTo((width * 9) / 16, 0);
		const name = card.getByRole('button', { name: longName }).first();
		const nameBox = await boxOf(name);
		expect(nameBox.x + nameBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width);
		expect(await name.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
	}
});

for (const theme of ['dark', 'light'] as const) {
	test(`the caption is readable over a white picture (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'game-card', theme);
		const card = page.getByTestId('any-picture').locator('[data-slot=game-card]').first();
		await card.scrollIntoViewIfNeeded();
		const name = await boxOf(card.getByText('Snowfield'));
		const box = await boxOf(card);
		// At the right of the name's top, where the veil is lightest and no letter is drawn.
		const [red, green, blue] = await pixelAt(page, box.x + box.width - 24, name.y + 1);
		// White text has 4.5:1 on a grey of level 118 or darker (#767676).
		for (const level of [red, green, blue]) expect(level).toBeLessThanOrEqual(118);
	});
}

test('the icon in place of a missing thumbnail is centred in the art', async ({ page }) => {
	await openDocsPage(page, 'game-card');
	const card = page.locator('[data-slot=game-card]').filter({ hasText: 'Rooftop trials' });
	const art = await boxOf(card.locator('[data-slot=game-card-art]'));
	const icon = await boxOf(card.locator('[data-slot=game-card-art] > svg'));
	expect(icon.width).toBe(32);
	expect(icon.x + icon.width / 2).toBeCloseTo(art.x + art.width / 2, 0);
	expect(icon.y + icon.height / 2).toBeCloseTo(art.y + art.height / 2, 0);
});

for (const theme of ['dark', 'light'] as const) {
	test(`the rings of a card over a picture lie between two bands of the page's colour (${theme})`, async ({
		page
	}) => {
		await openDocsPage(page, 'game-card', theme);
		const cards = page.getByTestId('continue');
		// A mid grey is the hardest ground for the ring in both themes.
		await cards.evaluate((element) => {
			element.style.background = 'grey';
			element.style.padding = '24px';
		});
		const ring = await tokenRgb(page, '--primary-strong');
		const background = await tokenRgb(page, '--background');
		/** Checks the colours to the left of a card, by their distance from it. */
		const expectAround = async (
			card: Locator,
			colours: [number, Awaited<ReturnType<typeof tokenRgb>>][]
		) => {
			await card.scrollIntoViewIfNeeded();
			const box = await boxOf(card);
			for (const [distance, colour] of colours) {
				const painted = await pixelAt(page, box.x - distance, box.y + box.height / 2);
				expect(isNear(painted, colour), `${distance} px out: ${painted}`).toBe(true);
			}
		};
		// The current card's ring is 3 px wide, 3 px out, and the band around it 2 px wide.
		const current = cards.locator('[data-slot=game-card]').first();
		await expectAround(current, [
			[1.5, background],
			[4.5, ring],
			[7, background]
		]);
		// The focus ring is 2 px wide, 2 px out, and the band around it as wide.
		const other = cards.locator('[data-slot=game-card]').nth(1);
		await other.getByRole('button').focus();
		await page.keyboard.press('Shift+Tab');
		await page.keyboard.press('Tab');
		await expectAround(other, [
			[1, background],
			[3, ring],
			[5, background]
		]);
	});
}

for (const theme of ['dark', 'light'] as const) {
	test(`the focus ring is drawn around the card (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'game-card', theme);
		const card = longNamed(page).nth(1);
		const name = card.getByRole('button', { name: longName }).first();
		await name.focus();
		expect(await name.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
		expect(await focusRingOf(name, '::after')).toBe('control');
		const box = await boxOf(card);
		const ring = await tokenRgb(page, '--primary-strong');
		// The ring is 2 px wide, 2 px off the card: it covers 2 to 4 px outside each edge, so the
		// pixel 3 px out is the ring's whatever the card's subpixel position.
		const middle = box.x + box.width / 2;
		const background = await tokenRgb(page, '--background');
		expect(isNear(await pixelAt(page, middle, box.y - 1), background)).toBe(true);
		expect(isNear(await pixelAt(page, middle, box.y - 3), ring)).toBe(true);
		expect(isNear(await pixelAt(page, box.x - 3, box.y + box.height / 2), ring)).toBe(true);
	});
}

test('the focus ring of the current card is outside its own ring', async ({ page }) => {
	await openDocsPage(page, 'game-card', 'light');
	const card = page.getByTestId('continue').locator('[data-current]');
	await page.keyboard.press('Shift');
	await card.getByRole('button').focus();
	const box = await boxOf(card);
	const middle = box.x + box.width / 2;
	// The card's own ring 3 to 6 px out, the page's colour, then the focus ring 8 to 10 px out.
	const colours = [
		[4.5, '--primary-strong'],
		[7, '--background'],
		[9, '--primary-strong']
	] as const;
	for (const [distance, token] of colours) {
		const painted = await pixelAt(page, middle, box.y - distance);
		expect(isNear(painted, await tokenRgb(page, token)), token).toBe(true);
	}
});

test("a card lifts 2 px under the pointer and the keyboard's focus", async ({ page }) => {
	await openDocsPage(page, 'game-card');
	const card = longNamed(page).first();
	expect(await styleOf(card, 'translate')).toBe('none');
	await card.hover();
	await expect.poll(() => styleOf(card, 'translate')).toBe('0px -2px');
	await page.mouse.move(0, 0);
	await expect.poll(() => styleOf(card, 'translate')).toBe('none');
	await page.keyboard.press('Shift');
	const name = card.getByRole('button', { name: longName });
	await name.focus();
	expect(await name.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
	expect(await styleOf(card, 'translate')).toBe('0px -2px');
});

/** Clicks at the element's centre, whatever is on top there, as a hand does. */
async function clickAt(page: Page, locator: Locator) {
	await pointTo(locator);
	await page.mouse.down();
	await page.mouse.up();
}

test('what is drawn on a card opens it, but its link and its buttons', async ({ page }) => {
	await openDocsPage(page, 'game-card');
	const card = page.getByTestId('controls').locator('[data-slot=game-card]').first();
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

test('the meta line of a wide card opens it, but its link', async ({ page }) => {
	await openDocsPage(page, 'game-card');
	const card = page.getByTestId('controls').locator('[data-slot=game-card]').nth(1);
	const opened = page.getByTestId('opened');
	await clickAt(page, card.getByRole('link', { name: 'Studio' }));
	await expect(page).toHaveURL(/#top$/);
	await expect(opened).toHaveText('Choose a card.');
	// Over "racing", at the line's start.
	const placed = await boxOf(card.locator('[data-slot=game-card-meta]'));
	await page.mouse.click(placed.x + 8, placed.y + placed.height / 2);
	await expect(opened).toHaveText('Opened the race');
});

/**
 * Browser tests of `Shelf`, on its docs page: the buttons move the row by the cards in view, skipping
 * none whatever the row's width, and stop with a card at its start; the focus brings a hidden card in view; the row runs to the edges its
 * `--shelf-bleed` reaches; and it has no buttons while its cards fit.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, openDocsPage } from '../../../test/browser.js';

test('the buttons move the row, a card at its start, up to each end', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await openDocsPage(page, 'shelf');
	const shelf = page.getByTestId('edges').locator('[data-slot=shelf]');
	const start = (await boxOf(shelf)).x;
	const cards = shelf.locator('[data-slot=shelf-cards] > *');
	const previous = shelf.getByRole('button', { name: 'Previous games' });
	const next = shelf.getByRole('button', { name: 'Next games' });
	await expect(previous).toHaveAttribute('aria-disabled', 'true');
	expect((await boxOf(cards.first())).x).toBeCloseTo(start, 0);

	await next.click();
	await expect(previous).not.toHaveAttribute('aria-disabled', 'true');
	// 574 px of cards in view, 640 less the 1 px borders and 32 px paddings, and a card every 240 px
	// (224 and a gap of 16): the row stops at the third one, the nearest.
	await expect.poll(async () => (await boxOf(cards.nth(2))).x).toBeCloseTo(start, 0);

	// By the keyboard, whose presses at the end the button takes and drops.
	for (let presses = 0; presses < 4; presses++) await next.press('Enter');
	await expect(next).toHaveAttribute('aria-disabled', 'true');
	await expect(next).toBeFocused();
});

// A card every 240 px, 224 of them the card: the row holds one whole at 366 px and two at 584 px, the
// next one cut near its end.
for (const { width, whole } of [
	{ width: 432, whole: 1 },
	{ width: 650, whole: 2 }
]) {
	for (const direction of ['ltr', 'rtl'] as const) {
		test(`the buttons skip no card in a ${width} px row (${direction})`, async ({ page }) => {
			await page.emulateMedia({ reducedMotion: 'reduce' });
			await openDocsPage(page, 'shelf');
			const frame = page.getByTestId('edges');
			await frame.evaluate(
				(element, set) => {
					element.style.width = `${set.width}px`;
					element.setAttribute('dir', set.direction);
				},
				{ width, direction }
			);
			const row = await boxOf(frame.locator('[data-slot=shelf]'));
			const cards = frame.locator('[data-slot=shelf-cards] > *');
			/** How far a card's start is from the row's. */
			const startOf = async (index: number) => {
				const card = await boxOf(cards.nth(index));
				return direction === 'ltr' ? card.x - row.x : row.x + row.width - card.x - card.width;
			};
			for (const first of [whole, 2 * whole]) {
				await frame.getByRole('button', { name: 'Next games' }).click();
				await expect.poll(() => startOf(first)).toBeCloseTo(0, 0);
			}
			for (const first of [whole, 0]) {
				await frame.getByRole('button', { name: 'Previous games' }).click();
				await expect.poll(() => startOf(first)).toBeCloseTo(0, 0);
			}
		});
	}
}

test('a card wider than the row takes a press of its own, up to each end', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await openDocsPage(page, 'shelf');
	const frame = page.getByTestId('edges');
	// 184 px of row for cards of 224 px.
	await frame.evaluate((element) => element.style.setProperty('width', '250px'));
	const row = await boxOf(frame.locator('[data-slot=shelf]'));
	const cards = frame.locator('[data-slot=shelf-cards] > *');
	const startOf = async (index: number) => (await boxOf(cards.nth(index))).x - row.x;
	const next = frame.getByRole('button', { name: 'Next games' });
	const previous = frame.getByRole('button', { name: 'Previous games' });
	for (let index = 1; index < 8; index++) {
		await next.click();
		await expect.poll(() => startOf(index)).toBeCloseTo(0, 0);
	}
	// The rest of the eighth and last card.
	await next.click();
	await expect(next).toHaveAttribute('aria-disabled', 'true');
	for (let index = 7; index >= 0; index--) {
		await previous.click();
		await expect.poll(() => startOf(index)).toBeCloseTo(0, 0);
	}
	await expect(previous).toHaveAttribute('aria-disabled', 'true');
});

test('the focus brings a hidden card in view', async ({ page }) => {
	await openDocsPage(page, 'shelf');
	const shelf = page.getByTestId('edges').locator('[data-slot=shelf]');
	const last = shelf.getByRole('link').last();
	await expect(last).not.toBeInViewport();
	await last.focus();
	await expect(last).toBeInViewport({ ratio: 1 });
});

test('the row runs to the edges', async ({ page }) => {
	await openDocsPage(page, 'shelf');
	const frame = page.getByTestId('edges');
	const frameBox = await boxOf(frame);
	const row = await boxOf(frame.locator('[data-slot=shelf-viewport]'));
	// Inside the frame's 1 px border.
	expect(row.x).toBeCloseTo(frameBox.x + 1, 0);
	expect(row.x + row.width).toBeCloseTo(frameBox.x + frameBox.width - 1, 0);
});

test('a row whose cards fit has no buttons', async ({ page }) => {
	await openDocsPage(page, 'shelf');
	await expect(page.getByTestId('fitting').getByRole('link')).toHaveCount(2);
	await expect(page.getByTestId('fitting').getByRole('button')).toHaveCount(0);
});

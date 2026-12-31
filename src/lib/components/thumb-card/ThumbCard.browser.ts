/**
 * Browser tests of `ThumbCard`, on its docs page: it is rounded like the other cards, the pointer
 * colours its border and draws no shadow around it, and the keyboard focus ring of a card that links or acts is the control ring, drawn around its border,
 * not clipped by the card.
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

test('a card is rounded like the other cards, 10 px', async ({ page }) => {
	await openDocsPage(page, 'thumb-card');
	const card = page.locator('[data-slot=thumb-card]').first();
	expect(await styleOf(card, 'border-top-left-radius')).toBe('10px');
});

test('the pointer colours the border of a card, with no shadow around it', async ({ page }) => {
	await openDocsPage(page, 'thumb-card');
	const card = page.locator('[data-slot=thumb-card][data-interactive]').first();
	const resting = await styleOf(card, 'border-top-color');
	await card.hover();
	expect(await styleOf(card, 'border-top-color')).not.toBe(resting);
	expect(await styleOf(card, 'border-top-width')).toBe('1px');
	expect(await styleOf(card, 'box-shadow')).toBe('none');
});

for (const theme of ['dark', 'light'] as const) {
	for (const [role, name] of [
		['link', 'A link'],
		['button', /^A button, pressed/]
	] as const) {
		test(`the focus ring of a ${role} card is drawn around it (${theme})`, async ({ page }) => {
			await openDocsPage(page, 'thumb-card', theme);
			const label = page.getByRole(role, { name });
			const card = page.locator('[data-slot=thumb-card]', { has: label });
			await label.focus();
			expect(await label.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
			expect(await focusRingOf(label, '::after')).toBe('control');
			const box = await boxOf(card);
			const primary = await tokenRgb(page, '--primary-strong');
			// The ring is 2 px wide, 2 px off the card's border box: 2 to 4 px outside each edge,
			// so the pixel 3 px out is the ring's whatever the card's subpixel position.
			const middleX = box.x + box.width / 2;
			const middleY = box.y + box.height / 2;
			expect(isNear(await pixelAt(page, middleX, box.y - 3), primary)).toBe(true);
			expect(isNear(await pixelAt(page, middleX, box.y + box.height + 3), primary)).toBe(true);
			expect(isNear(await pixelAt(page, box.x - 3, middleY), primary)).toBe(true);
			expect(isNear(await pixelAt(page, box.x + box.width + 3, middleY), primary)).toBe(true);
		});
	}
}

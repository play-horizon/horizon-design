/**
 * Browser tests of `RatingGroup`, on its docs page: a click on a star draws no focus ring while
 * the keyboard draws the kit's control ring, read-only stars show no pointer, a disabled group dims
 * its label, and the label keeps its normal line height.
 * @module
 */
import { expect, test } from '@playwright/test';
import { cardTitled, hasControlRing, openDocsPage, styleOf } from '../../../test/browser.js';

test('a click on a star draws no focus ring, the keyboard does', async ({ page }) => {
	await openDocsPage(page, 'rating-group');
	const group = cardTitled(page, 'Scales and states').getByRole('radiogroup', {
		name: 'Out of ten'
	});
	const star = group.getByRole('radio', { name: '4 stars' });
	await star.click();
	await expect(star).toBeFocused();
	await expect(star).toHaveAttribute('aria-checked', 'true');
	expect(await styleOf(star, 'outline-style')).toBe('none');
	expect(await styleOf(star, 'box-shadow')).toBe('none');

	// Ark takes the arrows once the pointer has left the stars.
	await page.mouse.move(0, 0);
	await page.keyboard.press('ArrowRight');
	const next = group.getByRole('radio', { name: '5 stars' });
	await expect(next).toBeFocused();
	expect(await styleOf(next, 'outline-style')).toBe('none');
	expect(await hasControlRing(next)).toBe(true);
});

test('read-only stars show no pointer, a disabled group dims its label', async ({ page }) => {
	await openDocsPage(page, 'rating-group');
	const card = cardTitled(page, 'Scales and states');
	const readOnly = card.getByRole('radiogroup', { name: 'Read-only' }).getByRole('radio');
	// Five stars, the default count.
	await expect(readOnly).toHaveCount(5);
	for (const star of await readOnly.all()) expect(await styleOf(star, 'cursor')).toBe('default');

	const label = card.locator('[data-slot=rating-group-label]', { hasText: 'Disabled' });
	expect(await styleOf(label, 'opacity')).toBe('0.5');
});

test('the label keeps its normal line height', async ({ page }) => {
	await openDocsPage(page, 'rating-group');
	const label = cardTitled(page, 'Scales and states')
		.locator('[data-slot=rating-group-label]')
		.first();
	// `text-sm`: 12.5 px at a line height of 1.45, so wrapped lines don't touch.
	expect(await styleOf(label, 'line-height')).toBe('18.125px');
});

/**
 * Browser tests of `Slider`, on its docs page: a long label wraps with its normal line height and
 * leaves the values on one line, the thumb shows a grab cursor, with no ring under the pointer, and a
 * click on the label focuses the thumb without a focus ring, which the keyboard still draws: the
 * control ring.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, focusRingOf, openDocsPage, styleOf } from '../../../test/browser.js';

test('a long label wraps with its line height, the values on one line', async ({ page }) => {
	await openDocsPage(page, 'slider');
	const short = await boxOf(
		cardTitled(page, 'One value and a range').locator('[data-slot=slider-value]').last()
	);
	const longCard = cardTitled(page, 'A long label');
	const long = await boxOf(longCard.locator('[data-slot=slider-value]'));
	const label = await boxOf(longCard.locator('[data-slot=slider-label]'));
	await expect(longCard.locator('[data-slot=slider-value]')).toHaveText('20, 80');
	expect(long.height).toBe(short.height);
	expect(label.height).toBeGreaterThan(short.height);
	// `text-sm`: 12.5 px at a line height of 1.45, so wrapped lines don't touch.
	expect(await styleOf(longCard.locator('[data-slot=slider-label]'), 'line-height')).toBe(
		'18.125px'
	);
});

test('the thumb shows a grab cursor, and the pointer draws no ring around it', async ({ page }) => {
	await openDocsPage(page, 'slider');
	const thumb = cardTitled(page, 'One value and a range').locator('[data-part=thumb]').first();
	expect(await styleOf(thumb, 'cursor')).toBe('grab');
	const resting = await styleOf(thumb, 'box-shadow');
	await thumb.hover();
	expect(await thumb.evaluate((element) => element.matches(':hover'))).toBe(true);
	expect(await styleOf(thumb, 'box-shadow')).toBe(resting);
});

test('a click on the label focuses the thumb without a focus ring, a key with one', async ({
	page
}) => {
	await openDocsPage(page, 'slider');
	const slider = cardTitled(page, 'One value and a range').locator('[data-slot=slider]').first();
	const thumb = slider.locator('[data-part=thumb]');
	await slider.locator('[data-slot=slider-label]').click();
	await expect(thumb).toBeFocused();
	expect(await thumb.evaluate((element) => element.matches(':focus-visible'))).toBe(false);
	expect(await focusRingOf(thumb)).toBeNull();

	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Tab');
	await expect(thumb).toBeFocused();
	expect(await thumb.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
	await expect.poll(() => focusRingOf(thumb)).toBe('control');
});

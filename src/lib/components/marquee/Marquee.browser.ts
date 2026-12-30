/**
 * Browser tests of `Marquee`, on its docs page: the keyboard can pause it (WCAG 2.2.2): the
 * region takes the focus, draws the control focus ring, and stays still while focused.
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

for (const theme of ['dark', 'light'] as const) {
	test(`the keyboard focus pauses it and rings it (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'marquee', theme);
		// The docs helper reduces motion, which stops every marquee: let this one move.
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		const region = page.getByRole('region', { name: 'Scrolling to the start' });
		const content = region.locator('[data-part=content]').first();
		expect(await styleOf(content, 'animation-play-state')).toBe('running');

		await page.keyboard.press('Tab');
		await region.focus();
		expect(await region.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
		expect(await styleOf(content, 'animation-play-state')).toBe('paused');
		expect(await focusRingOf(region)).toBe('control');
		// The 2 px ring is drawn 2 px off the region: the pixel 3 px out is the ring's.
		const box = await boxOf(region);
		const primary = await tokenRgb(page, '--primary-strong');
		expect(isNear(await pixelAt(page, box.x - 3, box.y + box.height / 2), primary)).toBe(true);

		await region.blur();
		expect(await styleOf(content, 'animation-play-state')).toBe('running');
	});
}

/**
 * Browser tests of `Tooltip`, on its docs page: it zooms in from its trigger as it shows, and out
 * toward it as it hides rather than vanishing. Animations are frozen at their start (Chrome
 * DevTools Protocol), so the one a tooltip plays is read however long the test takes.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import { cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

/** Freezes every animation of `page` at its start, with motion no longer reduced. */
async function freezeAnimations(page: Page): Promise<void> {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	const session = await page.context().newCDPSession(page);
	await session.send('Animation.enable');
	await session.send('Animation.setPlaybackRate', { playbackRate: 0 });
}

test('a tooltip zooms in from its trigger and out toward it', async ({ page }) => {
	await openDocsPage(page, 'tooltip');
	await freezeAnimations(page);
	const trigger = cardTitled(page, 'Its own trigger').getByRole('button', { name: 'Cloud saves' });
	await trigger.focus();
	const tooltip = page.getByRole('tooltip', { name: 'Saved games sync to every device.' });
	await expect(tooltip).toHaveAttribute('data-state', 'open');
	expect(await styleOf(tooltip, 'animation-name')).toBe('zoom-in');
	// Shown above its trigger, it grows from the middle of the trigger's top edge: Ark's 8 px gap
	// below its own bottom edge (its layout size, which the frozen zoom doesn't scale).
	const [width, height] = await tooltip.evaluate((element) => [
		(element as HTMLElement).offsetWidth,
		(element as HTMLElement).offsetHeight
	]);
	const [originX, originY] = (await styleOf(tooltip, 'transform-origin'))
		.split(' ')
		.map(parseFloat);
	expect(originX).toBeCloseTo(width / 2, 0);
	expect(originY).toBeCloseTo(height + 8, 0);

	await page.keyboard.press('Escape');
	await expect(tooltip).toHaveAttribute('data-state', 'closed');
	// Still shown while it fades out: Ark removes it once the animation ends.
	await expect(tooltip).toBeVisible();
	expect(await styleOf(tooltip, 'animation-name')).toBe('zoom-out');
});

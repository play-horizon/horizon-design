/**
 * Browser test helpers of the parts that scroll, which must hold the visually hidden elements of
 * their content (a text for assistive technology): `position: absolute`,
 * one is laid out in its nearest positioned ancestor, and in an ancestor of the scrolling part it
 * would stretch that ancestor past its clipped edge, so focusing it scrolls a title out of view.
 * @module
 */
import { expect, type Locator } from '@playwright/test';

/** Checks a visually hidden element of `part`'s content is laid out in `part`, and scrolls with it. */
export async function expectHoldsHiddenContent(part: Locator): Promise<void> {
	const held = await part.evaluate((element) => {
		const hidden = document.createElement('span');
		hidden.style.position = 'absolute';
		element.append(hidden);
		const holder = hidden.offsetParent;
		hidden.remove();
		return holder === element;
	});
	expect(held).toBe(true);
}

/**
 * Checks that of an open `overlay` only its `body` scrolls: focusing `last`, the body's last
 * control, scrolls the body, and the overlay can't be scrolled, so its title stays in view.
 */
export async function expectOnlyBodyScrolls(
	overlay: Locator,
	body: Locator,
	last: Locator
): Promise<void> {
	await last.focus();
	await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
	const scrolled = await overlay.evaluate((element) => {
		element.scrollTop = 1000;
		return element.scrollTop;
	});
	expect(scrolled).toBe(0);
}

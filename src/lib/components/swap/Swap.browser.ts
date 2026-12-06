/**
 * Browser tests of `Swap`, on its docs page: under reduced motion (which the docs page is opened
 * with) the new content shows at once, with no delay hiding it.
 * @module
 */
import { expect, test } from '@playwright/test';
import { cardTitled, openDocsPage } from '../../../test/browser.js';

test('under reduced motion, the new content shows at once', async ({ page }) => {
	await openDocsPage(page, 'swap');
	const card = cardTitled(page, 'Icon buttons');
	await card.getByRole('button', { name: 'Mute' }).click();
	const opacity = await card.getByRole('button', { name: 'Unmute' }).evaluate(async (button) => {
		// Two frames: the swap has rendered and its animation has started.
		await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
		const shown = button.querySelector('[data-slot=swap-indicator][data-state=open]');
		return shown ? getComputedStyle(shown).opacity : null;
	});
	expect(opacity).toBe('1');
});

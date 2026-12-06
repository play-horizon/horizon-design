/**
 * Browser tests of `AspectRatio`, on its docs page: the frame keeps its ratio and clips content
 * taller than it.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test('content taller than the frame is clipped to it', async ({ page }) => {
	await openDocsPage(page, 'aspect-ratio');
	const frame = cardTitled(page, 'Taller content').locator('[data-slot=aspect-ratio]');
	const box = await boxOf(frame);
	// A 240 px wide frame at 16 / 9 is 135 px high, whatever it holds.
	expect(box.width).toBe(240);
	expect(box.height).toBe(135);
	expect(await styleOf(frame, 'overflow')).toBe('hidden');
	const text = await boxOf(frame.locator('p'));
	expect(text.y + text.height).toBeGreaterThan(box.y + box.height);
});

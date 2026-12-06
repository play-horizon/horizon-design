/**
 * Browser tests of `Float`, on its docs page: pinned 24 px from its frame's edges (the safe area
 * is 0 on a desktop), and stacked above a `BottomNavigation`, lifted over the bar by a class.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

test('a bottom-right float keeps 24 px from the bottom and the right', async ({ page }) => {
	await openDocsPage(page, 'float');
	const card = cardTitled(page, 'Positions');
	const float = card.locator('[data-slot=float]').first();
	const frame = await boxOf(float.locator('xpath=..'));
	const box = await boxOf(float);
	// 24 px from the frame's padding box, inside its 1 px border.
	expect(frame.y + frame.height - (box.y + box.height)).toBe(25);
	expect(frame.x + frame.width - (box.x + box.width)).toBe(25);
});

test('it stacks above a bottom navigation, lifted over the bar', async ({ page }) => {
	await openDocsPage(page, 'float');
	const card = cardTitled(page, 'Above a bottom navigation');
	const float = card.locator('[data-slot=float]');
	const bar = card.locator('[data-slot=bottom-navigation]');
	expect(Number(await styleOf(float, 'z-index'))).toBeGreaterThan(
		Number(await styleOf(bar, 'z-index'))
	);
	const floatBox = await boxOf(float);
	const barBox = await boxOf(bar);
	expect(floatBox.y + floatBox.height).toBeLessThanOrEqual(barBox.y);
});

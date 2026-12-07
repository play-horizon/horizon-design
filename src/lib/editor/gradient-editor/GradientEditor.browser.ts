/**
 * Browser tests of `GradientEditor`, on its docs page: each stop's thumb is centred on its point
 * along the bar; the bar paints the gradient (at a quarter of its width, halfway between the first
 * two stops' colours, worked out by hand); a thumb dragged along the bar moves its stop and commits
 * it, while a press that moves nothing commits nothing; and the keyboard focus draws the control
 * ring on a thumb.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import { boxOf, focusRingOf, isNear, openDocsPage, pixelAt } from '../../../test/browser.js';

/** The playground's editor. */
function editor(page: Page) {
	return page.locator('[data-slot=gradient-editor]').first();
}

test("each stop's thumb is centred on its point along the bar", async ({ page }) => {
	await openDocsPage(page, 'gradient-editor');
	const bar = await boxOf(editor(page).locator('[data-slot=gradient-editor-bar]'));
	const thumbs = editor(page).getByRole('slider');
	await expect(thumbs).toHaveCount(3);
	for (const [index, at] of [0, 0.5, 1].entries()) {
		const thumb = await boxOf(thumbs.nth(index));
		expect(thumb.x + thumb.width / 2).toBeCloseTo(bar.x + at * bar.width, 0);
		expect(thumb.y + thumb.height / 2).toBeCloseTo(bar.y + bar.height / 2, 0);
	}
});

test('the bar paints the gradient', async ({ page }) => {
	await openDocsPage(page, 'gradient-editor');
	const bar = await boxOf(editor(page).locator('[data-slot=gradient-editor-bar]'));
	// A quarter of the way, halfway from (1, 0.9, 0.4) to (1, 0.35, 0.1): (1, 0.625, 0.25), near
	// the bar's top edge, above the thumbs.
	const colour = await pixelAt(page, bar.x + bar.width / 4, bar.y + 3);
	expect(isNear(colour, [255, 159, 64]), String(colour)).toBe(true);
});

test('a thumb dragged along the bar moves its stop, and commits it', async ({ page }) => {
	await openDocsPage(page, 'gradient-editor');
	const bar = await boxOf(editor(page).locator('[data-slot=gradient-editor-bar]'));
	const middle = await boxOf(editor(page).getByRole('slider').nth(1));
	const y = middle.y + middle.height / 2;
	await page.mouse.move(middle.x + middle.width / 2, y);
	await page.mouse.down();
	await page.mouse.move(bar.x + bar.width * 0.75, y, { steps: 5 });
	await page.mouse.up();
	await expect(page.locator('[data-slot=gradient-editor-committed]')).toContainText(
		'· 75% 1.00 0.35 0.10 1.00 ·'
	);
});

test('a press on a thumb that moves nothing commits nothing', async ({ page }) => {
	await openDocsPage(page, 'gradient-editor');
	const middle = editor(page).getByRole('slider').nth(1);
	await middle.click();
	await expect(middle).toBeFocused();
	await expect(page.locator('[data-slot=gradient-editor-committed]')).toHaveText(
		'Nothing committed'
	);
});

test('the keyboard focus draws the control ring on a thumb', async ({ page }) => {
	await openDocsPage(page, 'gradient-editor');
	const first = editor(page).getByRole('slider').first();
	await first.focus();
	await page.keyboard.press('ArrowRight');
	await expect.poll(() => focusRingOf(first)).toBe('control');
	await expect(page.locator('[data-slot=gradient-editor-value]')).toContainText('1% 1.00 0.90');
});

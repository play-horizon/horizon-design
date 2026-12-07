/**
 * Browser tests of `CurveEditor`, on its docs page (a curve from 0 to 2, with points at 0 % 0.5,
 * 25 % 1.5 and 100 % 0): each handle is centred on its point; the canvas draws the curve in the
 * primary colour between two points; a handle dragged on the plot moves its point and commits it,
 * while a press that moves nothing commits nothing; a double click on the plot adds a point there;
 * and the keyboard focus draws the control ring on a handle. Expected places worked out by hand.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import {
	boxOf,
	focusRingOf,
	isNear,
	openDocsPage,
	pixelAt,
	tokenRgb
} from '../../../test/browser.js';

/** The playground's editor, and the box of its plot's inner area (0 to 1, and the range). */
async function editor(page: Page) {
	const root = page.locator('[data-slot=curve-editor]').first();
	const area = await boxOf(root.locator('[data-slot=curve-editor-point]').first().locator('..'));
	/** The page's point at `at` along the line and value `value`, on the plot from 0 to 2. */
	const at = (along: number, value: number) => ({
		x: area.x + along * area.width,
		y: area.y + (1 - value / 2) * area.height
	});
	return { root, area, at };
}

test('each handle is centred on its point', async ({ page }) => {
	await openDocsPage(page, 'curve-editor');
	const { root, at } = await editor(page);
	const handles = root.getByRole('slider');
	await expect(handles).toHaveCount(3);
	for (const [index, [along, value]] of [
		[0, 0.5],
		[0.25, 1.5],
		[1, 0]
	].entries()) {
		const box = await boxOf(handles.nth(index));
		const expected = at(along, value);
		expect(box.x + box.width / 2).toBeCloseTo(expected.x, 0);
		expect(box.y + box.height / 2).toBeCloseTo(expected.y, 0);
	}
});

test('the canvas draws the curve in the primary colour', async ({ page }) => {
	await openDocsPage(page, 'curve-editor');
	const { at } = await editor(page);
	// Halfway from 25 % (1.5) to 100 % (0): 62.5 %, 0.75.
	const point = at(0.625, 0.75);
	const colour = await pixelAt(page, point.x, point.y);
	expect(isNear(colour, await tokenRgb(page, '--primary'), 24), String(colour)).toBe(true);
});

test('a handle dragged on the plot moves its point, and commits it', async ({ page }) => {
	await openDocsPage(page, 'curve-editor');
	const { root, at } = await editor(page);
	const handle = await boxOf(root.getByRole('slider').nth(1));
	await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
	await page.mouse.down();
	const target = at(0.5, 1);
	await page.mouse.move(target.x, target.y, { steps: 5 });
	await page.mouse.up();
	await expect(page.locator('[data-slot=curve-editor-committed]')).toHaveText(
		'0% 0.50 · 50% 1.00 · 100% 0.00'
	);
});

test('a press on a handle that moves nothing commits nothing', async ({ page }) => {
	await openDocsPage(page, 'curve-editor');
	const { root } = await editor(page);
	const handle = root.getByRole('slider').nth(1);
	await handle.click();
	await expect(handle).toHaveAttribute('data-selected', '');
	await expect(page.locator('[data-slot=curve-editor-committed]')).toHaveText('Nothing committed');
});

test('a double click on the plot adds a point there', async ({ page }) => {
	await openDocsPage(page, 'curve-editor');
	const { at } = await editor(page);
	const target = at(0.75, 2);
	await page.mouse.dblclick(target.x, target.y);
	await expect(page.locator('[data-slot=curve-editor-committed]')).toHaveText(
		'0% 0.50 · 25% 1.50 · 75% 2.00 · 100% 0.00'
	);
});

test('the keyboard focus draws the control ring on a handle', async ({ page }) => {
	await openDocsPage(page, 'curve-editor');
	const { root } = await editor(page);
	const first = root.getByRole('slider').first();
	await first.focus();
	await page.keyboard.press('ArrowRight');
	await expect.poll(() => focusRingOf(first)).toBe('control');
	await expect(page.locator('[data-slot=curve-editor-committed]')).toHaveText(
		'1% 0.50 · 25% 1.50 · 100% 0.00'
	);
});

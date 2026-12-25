/**
 * Browser tests of `GradientEditor`, on its docs page: each stop's thumb is centred on its point
 * along the bar; the bar paints the gradient (at a quarter of its width, halfway between the first
 * two stops' colours, worked out by hand); a thumb dragged along the bar moves its stop and commits
 * it, while a press that moves nothing commits nothing; a stop's colour dragged through black keeps
 * its hue, and another stop then shows its own; the thumbs are as high as the slider; the
 * selected stop's colour, point and buttons are one height, the last two under the colour in a
 * narrow place; and the keyboard focus draws the control ring on a thumb.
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

test("a stop's colour dragged through black keeps its hue, for that stop alone", async ({
	page
}) => {
	await openDocsPage(page, 'gradient-editor');
	const thumbs = editor(page).locator('[data-slot=gradient-editor-stop]');
	const hex = editor(page).locator('[data-slot=color-picker-hex]');
	const value = page.locator('[data-slot=gradient-editor-value]');
	const committed = page.locator('[data-slot=gradient-editor-committed]');
	const openPicker = page.locator('[data-slot=color-picker-content][data-state=open]');
	/** Drags the selected stop's colour under its area, to black, and lets go of it there. */
	const dragToBlack = async () => {
		await editor(page).getByRole('button', { name: 'Choose a colour' }).click();
		const box = await boxOf(openPicker.locator('[data-part=area]'));
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
		await page.mouse.down();
		await page.mouse.move(box.x + box.width / 2, box.y + box.height + 20);
		return box;
	};
	await thumbs.nth(0).click();
	await hex.fill('#0000ff');
	await hex.press('Enter');
	const box = await dragToBlack();
	await expect(value).toHaveText(/^0% 0\.00 0\.00 0\.00 1\.00 ·/);
	// Past the area's top right corner, the hue alone.
	await page.mouse.move(box.x + box.width + 20, box.y - 5);
	await expect(value).toHaveText(/^0% 0\.00 0\.00 1\.00 1\.00 ·/);
	await page.mouse.move(box.x + box.width / 2, box.y + box.height + 20);
	await page.mouse.up();
	await expect(committed).toHaveText(/^0% 0\.00 0\.00 0\.00 1\.00 ·/);
	const hue = openPicker.getByRole('slider', { name: 'Hue' });
	await expect(hue).toHaveAttribute('aria-valuetext', '240 degrees');

	// The last stop, given the same black, doesn't take the first one's hue.
	await page.keyboard.press('Escape');
	await expect(openPicker).toHaveCount(0);
	await thumbs.nth(2).click();
	await hex.fill('#000000');
	await hex.press('Enter');
	await editor(page).getByRole('button', { name: 'Choose a colour' }).click();
	await expect(hue).toHaveAttribute('aria-valuetext', '0 degrees');
});

test("the selected stop's fields and buttons are 26 px high", async ({ page }) => {
	await openDocsPage(page, 'gradient-editor');
	for (const part of [
		editor(page).locator('[data-slot=color-picker-hex]'),
		editor(page).locator('[data-slot=color-picker] [data-part=trigger]'),
		editor(page).locator('[data-field-frame]'),
		editor(page).getByRole('button', { name: 'Add a stop' })
	]) {
		expect((await boxOf(part)).height).toBe(26);
	}
});

test('in a narrow place, the point and the buttons go under the colour', async ({ page }) => {
	await openDocsPage(page, 'gradient-editor');
	await editor(page).evaluate((element) => (element.style.width = '176px'));
	const colour = await boxOf(editor(page).locator('[data-slot=color-picker]'));
	const position = await boxOf(editor(page).locator('[data-field-frame]'));
	const remove = await boxOf(editor(page).getByRole('button', { name: 'Remove the stop' }));
	expect(colour.width).toBe(176);
	expect([position.x, position.y, position.width]).toEqual([colour.x, colour.y + 26 + 6, 80]);
	expect([remove.x + remove.width, remove.y]).toEqual([colour.x + 176, position.y]);
});

test("the thumbs stay inside the slider's height", async ({ page }) => {
	await openDocsPage(page, 'gradient-editor');
	const slider = await boxOf(editor(page).locator('[data-slot=gradient-editor-slider]'));
	const thumb = await boxOf(editor(page).getByRole('slider').first());
	expect([thumb.y, thumb.height]).toEqual([slider.y, slider.height]);
});

test('the keyboard focus draws the control ring on a thumb', async ({ page }) => {
	await openDocsPage(page, 'gradient-editor');
	const first = editor(page).getByRole('slider').first();
	await first.focus();
	await page.keyboard.press('ArrowRight');
	await expect.poll(() => focusRingOf(first)).toBe('control');
	await expect(page.locator('[data-slot=gradient-editor-value]')).toContainText('1% 1.00 0.90');
});

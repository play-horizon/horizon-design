/**
 * Browser tests of `CurveEditor`, on its docs page (a curve from 0 to 2, with points at 0 % 0.5,
 * 25 % 1.5 and 100 % 0): each handle is centred on its point; the curve is in the
 * primary colour between two points, and follows it where an ancestor changes it; a handle dragged on the plot moves its point and commits it,
 * while a press that moves nothing commits nothing; a double click on the plot adds a point there;
 * in a narrow place the buttons go under the fields; the keyboard focus draws the control ring on a
 * handle; and a disabled editor dims its plot, its fields and its buttons by half, once. Expected
 * places worked out by hand.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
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

test('the curve is in the primary colour, and follows it where an ancestor changes it', async ({
	page
}) => {
	await openDocsPage(page, 'curve-editor');
	const { root, at } = await editor(page);
	// Halfway from 25 % (1.5) to 100 % (0): 62.5 %, 0.75.
	const point = at(0.625, 0.75);
	const isDrawnIn = async (token: string) =>
		isNear(await pixelAt(page, point.x, point.y), await tokenRgb(page, token), 24);
	expect(await isDrawnIn('--primary')).toBe(true);
	await root.evaluate((element) => element.style.setProperty('--primary', 'var(--muted)'));
	expect(await isDrawnIn('--muted')).toBe(true);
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

test('a disabled editor dims its plot, its fields and its buttons by half, once', async ({
	page
}) => {
	await openDocsPage(page, 'curve-editor');
	await page.getByText('disabled', { exact: true }).click();
	const { root } = await editor(page);
	/** How opaque an element is drawn: its opacity times that of every element around it. */
	const drawnOpacity = (locator: Locator) =>
		locator.evaluate((element) => {
			let opacity = 1;
			for (let at: Element | null = element; at; at = at.parentElement) {
				opacity *= Number(getComputedStyle(at).opacity);
			}
			return opacity;
		});
	for (const part of [
		root.getByRole('slider').first(),
		root.locator('[data-field-frame]').first(),
		root.locator('[data-field-frame]').last(),
		root.getByRole('button', { name: 'Add a point' }),
		root.getByRole('button', { name: 'Remove the point' })
	]) {
		await expect.poll(() => drawnOpacity(part)).toBe(0.5);
	}
});

test('in a narrow place, the buttons go under the fields', async ({ page }) => {
	await openDocsPage(page, 'curve-editor');
	const { root } = await editor(page);
	await root.evaluate((element) => (element.style.width = '176px'));
	const [at, value] = [
		root.locator('[data-field-frame]').first(),
		root.locator('[data-field-frame]').last()
	];
	const add = root.getByRole('button', { name: 'Add a point' });
	const remove = root.getByRole('button', { name: 'Remove the point' });
	const edge = await boxOf(root);
	const [atBox, valueBox, addBox, removeBox] = [
		await boxOf(at),
		await boxOf(value),
		await boxOf(add),
		await boxOf(remove)
	];
	// 80 px, a gap of 6 px, then what is left of the 176.
	expect([atBox.width, valueBox.width]).toEqual([80, 90]);
	expect(valueBox.y).toBe(atBox.y);
	expect(addBox.y).toBe(atBox.y + 26 + 6);
	expect(removeBox.x + removeBox.width).toBe(edge.x + 176);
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

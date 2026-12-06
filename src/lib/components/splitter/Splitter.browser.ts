/**
 * Browser tests of `Splitter`, on its docs page: a resize handle draws a 6 px line, and a pointer
 * grabs it anywhere in the 24 px band centred on that line, in both orientations; focused from the
 * keyboard, it draws a 2 px ring 2 px outside its line, and a drag draws none.
 * @module
 */
import { expect, test, type Locator } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';

/** Whether the point at `offset` px across the handle's line, from its centre, hits the handle. */
async function hitsHandle(handle: Locator, offset: number, across: 'x' | 'y'): Promise<boolean> {
	const box = await boxOf(handle);
	const x = box.x + box.width / 2 + (across === 'x' ? offset : 0);
	const y = box.y + box.height / 2 + (across === 'y' ? offset : 0);
	return handle.evaluate(
		(element, point) => document.elementFromPoint(point.x, point.y) === element,
		{ x, y }
	);
}

for (const [label, across] of [
	['Resize the inspector', 'x'],
	['Resize the console', 'y']
] as const) {
	test(`the handle "${label}" is a 6 px line in a 24 px target`, async ({ page }) => {
		await openDocsPage(page, 'splitter');
		const handle = cardTitled(page, 'Orientations').getByRole('separator', { name: label });
		const box = await boxOf(handle);
		expect(across === 'x' ? box.width : box.height).toBe(6);
		// The band's edges sit 12 px from the centre; layout snaps them to device pixels, so the
		// points probed stay a pixel inside and outside them.
		for (const offset of [-11, 0, 11]) {
			expect(await hitsHandle(handle, offset, across), `${offset} px`).toBe(true);
		}
		for (const offset of [-13, 13]) {
			expect(await hitsHandle(handle, offset, across), `${offset} px`).toBe(false);
		}
	});
}

test('a handle focused from the keyboard draws its ring 2 px outside its line', async ({
	page
}) => {
	await openDocsPage(page, 'splitter');
	const handle = cardTitled(page, 'Orientations').getByRole('separator', {
		name: 'Resize the inspector'
	});
	const box = await boxOf(handle);
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width / 2 - 20, box.y + box.height / 2);
	await page.mouse.up();
	expect(await styleOf(handle, 'box-shadow')).toBe('none');
	// The drag left the focus on the handle: the keyboard moves it away and back.
	await page.keyboard.press('Tab');
	await page.keyboard.press('Shift+Tab');
	await expect(handle).toBeFocused();
	// The offset's 2 px band in the page's colour, then the 2 px ring around it: 4 px in all.
	const shadow = await styleOf(handle, 'box-shadow');
	expect(shadow).toContain('0px 0px 0px 2px');
	expect(shadow).toContain('0px 0px 0px 4px');
});

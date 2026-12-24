/**
 * Browser test of the native inputs that form controls hide, on the controls' docs pages: each one
 * is positioned in its own control, so in a scrolled area (a dialog's body, a panel) it moves with
 * the control. One left behind would make the area's parent scroll when the input takes focus.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, openDocsPage } from '../../test/browser.js';

/** The controls that hide a native input: their docs page, and the part that holds the input. */
const controls = [
	{ id: 'checkbox', holder: '[data-scope=checkbox][data-part=root]', input: 'input' },
	{ id: 'switch', holder: '[data-scope=switch][data-part=root]', input: 'input' },
	{ id: 'radio-group', holder: '[data-scope=radio-group][data-part=item]', input: 'input' },
	{ id: 'segment-group', holder: '[data-scope=segment-group][data-part=item]', input: 'input' },
	{ id: 'file-upload', holder: '[data-scope=file-upload][data-part=root]', input: '[type=file]' },
	{ id: 'pin-input', holder: '[data-scope=pin-input][data-part=root]', input: ':scope > input' },
	{
		id: 'color-picker',
		holder: '[data-scope=color-picker][data-part=root]',
		input: ':scope > input'
	},
	{ id: 'select', holder: '[data-scope=select][data-part=root]', input: 'select' }
];

for (const { id, holder, input } of controls) {
	test(`the input ${id} hides scrolls with it`, async ({ page }) => {
		await openDocsPage(page, id);
		const control = page.locator('main').locator(holder).first();
		const hidden = control.locator(input);
		await expect(hidden).toHaveCSS('position', 'absolute');
		// Puts the control in a scrolled area that isn't positioned, with room to scroll.
		const area = await control.evaluateHandle((element) => {
			const scroller = document.createElement('div');
			scroller.style.cssText = 'height: 200px; overflow: auto';
			const room = document.createElement('div');
			room.style.height = '1000px';
			element.before(scroller);
			scroller.append(element, room);
			return scroller;
		});
		const before = { control: await boxOf(control), hidden: await boxOf(hidden) };
		// Reading the box lays the page out at the new scroll position.
		await area.evaluate((scroller) => (scroller.scrollTop = 50));
		expect((await boxOf(control)).y).toBeCloseTo(before.control.y - 50, 0);
		expect((await boxOf(hidden)).y).toBeCloseTo(before.hidden.y - 50, 0);
	});
}

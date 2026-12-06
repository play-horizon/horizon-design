/**
 * Browser tests of `Clipboard`, on its docs page: the field is a text field from edge to edge
 * (the text cursor, a click that selects the whole value), a long value is cut at the field's end
 * and scrolls to it by the keyboard and the mouse, the field and its button stay inside their
 * container, and both are as high as an `md` control; the copy button the keyboard reaches draws
 * the kit's control ring.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import { boxOf, cardTitled, hasControlRing, openDocsPage, styleOf } from '../../../test/browser.js';

const longValue = 'https://horizon.example/games/sky-racer/places/lobby?session=4f1c9e2a7b3d';

/** The "Variants" card's field named `name`. */
function field(page: Page, name: string) {
	return cardTitled(page, 'Variants').getByRole('textbox', { name });
}

test('the whole field shows the text cursor, and a click selects the value', async ({ page }) => {
	await openDocsPage(page, 'clipboard');
	const input = field(page, 'Invite link');
	const box = await boxOf(input);
	// A point in the field's padding, left of the first character.
	const x = box.x + 2;
	const y = box.y + box.height / 2;
	const hit = await page.evaluate(
		([pointX, pointY]) => document.elementFromPoint(pointX, pointY)?.getAttribute('data-slot'),
		[x, y]
	);
	expect(hit).toBe('clipboard-input');
	expect(await styleOf(input, 'cursor')).toBe('text');

	await page.mouse.click(x, y);
	await expect(input).toBeFocused();
	const selection = await input.evaluate((element: HTMLInputElement) => [
		element.selectionStart,
		element.selectionEnd
	]);
	expect(selection).toEqual([0, 'https://horizon.example/invite/7Kq2'.length]);
});

test("a long value scrolls to its end, by the keyboard and the mouse's wheel", async ({ page }) => {
	await openDocsPage(page, 'clipboard');
	const input = field(page, 'Place link');
	await expect(input).toHaveValue(longValue);
	const scroll = () =>
		input.evaluate((element) => ({
			left: element.scrollLeft,
			end: element.scrollWidth - element.clientWidth
		}));
	expect((await scroll()).left).toBe(0);
	expect((await scroll()).end).toBeGreaterThan(0);

	await input.focus();
	await page.keyboard.press('End');
	await expect.poll(async () => (await scroll()).left).toBe((await scroll()).end);
	await page.keyboard.press('Home');
	await expect.poll(async () => (await scroll()).left).toBe(0);

	const box = await boxOf(input);
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.wheel(1000, 0);
	await expect.poll(async () => (await scroll()).left).toBe((await scroll()).end);
});

test('the fields stay inside their container, as high as an md control', async ({ page }) => {
	await openDocsPage(page, 'clipboard');
	// The card's grid is `max-w-sm`: 384 px.
	const grid = await boxOf(cardTitled(page, 'Variants').locator('.grid').first());
	expect(grid.width).toBe(384);
	for (const name of ['Invite link', 'Invite code', 'Place link']) {
		const control = cardTitled(page, 'Variants')
			.locator('[data-slot=clipboard-control]')
			.filter({ has: page.getByRole('textbox', { name }) });
		const input = await boxOf(control.getByRole('textbox'));
		const button = await boxOf(control.getByRole('button'));
		expect(input.x, name).toBe(grid.x);
		expect(button.x + button.width, name).toBe(grid.x + grid.width);
		expect(input.height, name).toBe(30);
		expect(button.height, name).toBe(30);
		expect(button.width, name).toBe(30);
	}
});

test('the copy button draws the control ring for the keyboard', async ({ page }) => {
	await openDocsPage(page, 'clipboard');
	const input = field(page, 'Invite link');
	const button = cardTitled(page, 'Variants').getByRole('button').first();
	await input.focus();
	await page.keyboard.press('Tab');
	await expect(button).toBeFocused();
	expect(await hasControlRing(button)).toBe(true);
});

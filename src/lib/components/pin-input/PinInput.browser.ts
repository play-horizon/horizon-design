/**
 * Browser tests of `PinInput`, on its docs page: the label keeps its line height and sits 6 px
 * above the fields; each field is a 40 px square drawn with the field recipe, its text `text-md`;
 * two groups are parted by a line, and the fields narrow in a row too short for their squares;
 * a code pasted into groups drops its hyphen and replaces the one typed, and a part of one goes from
 * the focused field on; a refused paste changes nothing, and a read-only code takes none;
 * a hint sits under the fields; a code typed before the page hydrates (into the first field, as
 * nothing moves the focus yet) is spread over the fields by hydration and reaches the bound value.
 * @module
 */
import { expect, test, type Locator } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { expectFieldRecipe } from '../../../test/field.js';
import { openDocsPageBeforeHydration } from '../../../test/hydration.js';

/** Pastes `text` into `cell`, as the browser does on Ctrl+V. */
async function paste(cell: Locator, text: string): Promise<void> {
	await cell.evaluate((element, pasted) => {
		const clipboardData = new DataTransfer();
		clipboardData.setData('text/plain', pasted);
		element.dispatchEvent(
			new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true })
		);
	}, text);
}

/** Waits until `cells` hold the characters of `code`, one each. */
async function expectCode(cells: Locator, code: string): Promise<void> {
	for (const [index, character] of Array.from(code).entries()) {
		await expect(cells.nth(index)).toHaveValue(character);
	}
}

test('the label keeps its line height and sits 6 px above the fields', async ({ page }) => {
	await openDocsPage(page, 'pin-input');
	const field = cardTitled(page, 'States').locator('[data-slot=pin-input]').first();
	const label = await boxOf(field.locator('[data-slot=pin-input-label]'));
	// `text-sm`: 12.5 px at a line height of 1.45.
	expect(label.height).toBeCloseTo(18.125, 1);
	const control = await boxOf(field.locator('[data-part=control]'));
	expect(control.y - (label.y + label.height)).toBeCloseTo(6, 1);
});

test('each field is a 40 px square drawn with the field recipe', async ({ page }) => {
	await openDocsPage(page, 'pin-input');
	const cell = cardTitled(page, 'Hint and masking').locator('[data-part=input]').first();
	const box = await boxOf(cell);
	expect(box.width).toBe(40);
	expect(box.height).toBe(40);
	// `text-md`: 0.875rem.
	expect(await styleOf(cell, 'font-size')).toBe('14px');
	await expectFieldRecipe(cell);
});

test('two groups are parted by a line, and their fields narrow to the room they have', async ({
	page
}) => {
	await openDocsPage(page, 'pin-input');
	const field = cardTitled(page, 'Groups').locator('[data-slot=pin-input]');
	const cells = field.locator('[data-part=input]');
	const line = await boxOf(field.locator('[data-slot=pin-input-separator]'));
	const fourth = await boxOf(cells.nth(3));
	const fifth = await boxOf(cells.nth(4));
	// The row's 8 px gap on each side of the line.
	expect(line.x - (fourth.x + fourth.width)).toBeCloseTo(8, 1);
	expect(fifth.x - (line.x + line.width)).toBeCloseTo(8, 1);
	expect(fourth.width).toBe(40);

	await field.evaluate((element) => {
		element.style.width = '336px';
	});
	// 336 px less the 8 px line and 8 gaps of 8 px, shared by 8 fields.
	expect((await boxOf(cells.first())).width).toBeCloseTo(33, 1);
	expect((await boxOf(cells.first())).height).toBe(40);
});

test('a code pasted with its hyphen replaces the one typed, wherever the focus is', async ({
	page
}) => {
	await openDocsPage(page, 'pin-input');
	const cells = cardTitled(page, 'Groups').locator('[data-part=input]');
	// The docs fill 6 of the 8 fields: the focus is after them.
	await cells.nth(6).focus();
	await paste(cells.nth(6), ' P4R8-ZW3N ');
	await expectCode(cells, 'P4R8ZW3N');
	await expect(cells.nth(7)).toBeFocused();
});

test('the end of a code pasted goes from the focused field on', async ({ page }) => {
	await openDocsPage(page, 'pin-input');
	const cells = cardTitled(page, 'Groups').locator('[data-part=input]');
	await cells.nth(6).focus();
	await paste(cells.nth(6), 'XA');
	await expectCode(cells, 'K7M29QXA');
});

test('a paste the code refuses changes nothing, the focus included', async ({ page }) => {
	await openDocsPage(page, 'pin-input');
	const cells = cardTitled(page, 'Groups').locator('[data-part=input]');
	await cells.nth(6).focus();
	await paste(cells.nth(6), 'P4R8-ZW3!');
	await page.keyboard.type('x');
	await expectCode(cells, 'K7M29Qx');
});

test('a read-only code takes no paste', async ({ page }) => {
	await openDocsPage(page, 'pin-input');
	const cells = cardTitled(page, 'States')
		.locator('[data-slot=pin-input]')
		.nth(1)
		.locator('[data-part=input]');
	await cells.first().focus();
	await paste(cells.first(), '9999');
	// A frame later, when Ark would have written it.
	await page.evaluate(
		() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
	);
	await expectCode(cells, '4207');
});

test('a hint sits under the fields', async ({ page }) => {
	await openDocsPage(page, 'pin-input');
	const field = cardTitled(page, 'Hint and masking').locator('[data-slot=pin-input]').first();
	const control = await boxOf(field.locator('[data-part=control]'));
	const hint = await boxOf(field.getByText('Enter the 5-digit code sent to your email.'));
	expect(hint.y).toBeCloseTo(control.y + control.height + 6, 1);
});

test('a code typed before hydration is spread over the fields and bound', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'pin-input');
	const digit = (index: number) => page.getByRole('textbox', { name: `Digit ${index} of 6` });
	// A letter isn't taken by a numeric code.
	await digit(1).pressSequentially('12a34');
	await hydrate();
	for (const [index, character] of ['1', '2', '3', '4', '', ''].entries()) {
		await expect(digit(index + 1)).toHaveValue(character);
	}
	await expect(page.getByText('Value: 1234', { exact: true })).toBeVisible();
});

test('a field focused before hydration takes what is typed after it', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'pin-input');
	const digit = (index: number) => page.getByRole('textbox', { name: `Digit ${index} of 6` });
	await digit(1).focus();
	await hydrate();
	await page.keyboard.type('1234');
	for (const [index, character] of ['1', '2', '3', '4', '', ''].entries()) {
		await expect(digit(index + 1)).toHaveValue(character);
	}
	await expect(page.getByText('Value: 1234', { exact: true })).toBeVisible();
});

test('a code typed before hydration goes on after it', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'pin-input');
	const digit = (index: number) => page.getByRole('textbox', { name: `Digit ${index} of 6` });
	await digit(1).pressSequentially('12');
	await hydrate();
	await expect(digit(3)).toBeFocused();
	await page.keyboard.type('34');
	await expect(page.getByText('Value: 1234', { exact: true })).toBeVisible();
});

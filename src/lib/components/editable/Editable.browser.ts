/**
 * Browser tests of `Editable`, on its docs page: focus returns to the text when an edit ends by a
 * key, without starting a new edit, and stays where a press outside put it; a disabled text is
 * dimmed with no hover look, a read-only one has no hover look either, undimmed; a long value keeps
 * the text as tall as the field; at every size, the text and the field are 26, 30 or 40 px high,
 * and the field, being edited, has the primary border and soft ring of the field recipe; the text
 * given back the focus by a key draws the field's ring.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { tokenColour } from '../../../test/token.js';

/** Resolves once the page has drawn two more frames, so what Ark schedules for the next one ran. */
function nextFrames(page: Page): Promise<void> {
	return page.evaluate(
		() =>
			new Promise<void>((resolve) =>
				requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
			)
	);
}

/** The text and the field of the example in the card titled `title`. */
function partsOf(page: Page, title: string): { preview: Locator; input: Locator } {
	const card = cardTitled(page, title);
	return {
		preview: card.locator('[data-slot=editable-preview]'),
		input: card.locator('[data-slot=editable-input]')
	};
}

for (const key of ['Enter', 'Escape']) {
	test(`focus returns to the text after ${key}, without a new edit`, async ({ page }) => {
		await openDocsPage(page, 'editable');
		const { preview, input } = partsOf(page, 'With a label');
		await preview.click();
		await expect(input).toBeFocused();
		await page.keyboard.press(key);
		await expect(preview).toBeFocused();
		await nextFrames(page);
		await expect(preview).toBeFocused();
		await expect(input).toBeHidden();
		expect(await styleOf(preview, 'border-top-color')).toBe(
			await tokenColour(page, '--primary-strong')
		);
		expect(await styleOf(preview, 'box-shadow')).toMatch(/ \/ 0\.2\) 0px 0px 0px 3px/);
	});
}

test('focus stays where a press outside put it', async ({ page }) => {
	await openDocsPage(page, 'editable');
	const { preview, input } = partsOf(page, 'With a label');
	await preview.click();
	await expect(input).toBeFocused();
	await cardTitled(page, 'With a label').locator('[data-slot=card-title]').click();
	await expect(input).toBeHidden();
	await nextFrames(page);
	expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('a disabled text is dimmed, with no hover look and no text cursor', async ({ page }) => {
	await openDocsPage(page, 'editable');
	const { preview } = partsOf(page, 'Disabled');
	await preview.hover();
	expect(await styleOf(preview, 'opacity')).toBe('0.5');
	expect(await styleOf(preview, 'cursor')).toBe('not-allowed');
	expect(await styleOf(preview, 'border-top-color')).toBe('rgba(0, 0, 0, 0)');
	expect(await styleOf(preview, 'background-color')).toBe('rgba(0, 0, 0, 0)');
});

test('a read-only text is not dimmed, with no hover look and no text cursor', async ({ page }) => {
	await openDocsPage(page, 'editable');
	const { preview } = partsOf(page, 'Read-only');
	await preview.hover();
	expect(await styleOf(preview, 'opacity')).toBe('1');
	expect(await styleOf(preview, 'cursor')).toBe('default');
	expect(await styleOf(preview, 'border-top-color')).toBe('rgba(0, 0, 0, 0)');
	expect(await styleOf(preview, 'background-color')).toBe('rgba(0, 0, 0, 0)');
});

test('an editable text shows its hover look and a text cursor', async ({ page }) => {
	await openDocsPage(page, 'editable');
	const { preview } = partsOf(page, 'With a label');
	expect(await styleOf(preview, 'cursor')).toBe('text');
	await preview.hover();
	await expect.poll(() => styleOf(preview, 'background-color')).not.toBe('rgba(0, 0, 0, 0)');
});

test('a long value keeps the text on one line, as tall as the field', async ({ page }) => {
	await openDocsPage(page, 'editable');
	const { preview, input } = partsOf(page, 'Long value');
	const text = await boxOf(preview);
	expect(await styleOf(preview, 'text-overflow')).toBe('ellipsis');
	await preview.click();
	await expect(input).toBeFocused();
	expect(text.height).toBeCloseTo((await boxOf(input)).height, 0);
});

test('the text and the field share the size, the field drawn with the field recipe', async ({
	page
}) => {
	await openDocsPage(page, 'editable');
	const card = cardTitled(page, 'Sizes');
	const primary = await tokenColour(page, '--primary-strong');
	for (const [index, height] of [26, 30, 40].entries()) {
		const preview = card.locator('[data-slot=editable-preview]').nth(index);
		const input = card.locator('[data-slot=editable-input]').nth(index);
		expect((await boxOf(preview)).height).toBe(height);
		await preview.click();
		await expect(input).toBeFocused();
		expect((await boxOf(input)).height).toBe(height);
		expect(await styleOf(input, 'border-top-color')).toBe(primary);
		expect(await styleOf(input, 'box-shadow')).toMatch(/ \/ 0\.2\) 0px 0px 0px 3px/);
		await page.keyboard.press('Escape');
		await expect(input).toBeHidden();
	}
});

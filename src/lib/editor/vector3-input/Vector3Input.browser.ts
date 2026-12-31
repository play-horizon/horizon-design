/**
 * Browser tests of `Vector3Input`, on its docs page, in both themes: the three fields share the
 * row and are small fields (26 px), 48 px under the touch density; the keyboard focus draws the
 * field ring on the field holding it; dragging an axis letter sideways scrubs its value, by larger
 * or finer steps with Shift or Alt, and letting it go commits it; the axis letters keep 4.5:1 on the
 * field, whose number is at its end; a read-only vector has no boxes, disabled too, only its text, each
 * number beside its letter, and the focus's ring; a number
 * too long for its field ends with an ellipsis; and a number typed before the page hydrates survives
 * hydration and reaches the value, and is committed when the field was left before it.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	contrastOf,
	dragScrubber,
	focusRingOf,
	openDocsPage,
	styleOf,
	useTouchDensity,
	type Theme
} from '../../../test/browser.js';
import { openDocsPageBeforeHydration } from '../../../test/hydration.js';

for (const theme of ['dark', 'light'] as Theme[]) {
	test(`the fields share the row, 26 px high, 48 px under the touch density (${theme})`, async ({
		page
	}) => {
		await openDocsPage(page, 'vector3-input', theme);
		const group = page.getByRole('group', { name: 'Position' }).first();
		const frames = group.locator('[data-field-frame]');
		await expect(frames).toHaveCount(3);
		const row = await boxOf(group);
		const boxes = await Promise.all((await frames.all()).map((frame) => boxOf(frame)));
		for (const box of boxes) {
			expect(box.height).toBe(26);
			expect(box.y).toBe(row.y);
		}
		// Side by side, 4 px apart, filling the row.
		expect(boxes[1].x - (boxes[0].x + boxes[0].width)).toBe(4);
		expect(boxes[2].x + boxes[2].width).toBeCloseTo(row.x + row.width, 0);
		await useTouchDensity(page);
		for (const frame of await frames.all()) expect((await boxOf(frame)).height).toBe(48);
	});

	test(`an axis letter keeps 4.5:1 at the field's start, its number is at the end (${theme})`, async ({
		page
	}) => {
		await openDocsPage(page, 'vector3-input', theme);
		const group = page.getByRole('group', { name: 'Position' }).first();
		const letters = group.locator('[data-slot=number-field-scrubber]');
		const number = group.getByRole('spinbutton', { name: 'X' });
		expect(await styleOf(number, 'text-align')).toBe('right');
		expect(await styleOf(number, 'font-family')).toMatch(/mono/i);
		for (const letter of await letters.all()) {
			expect(await contrastOf(letter)).toBeGreaterThanOrEqual(4.5);
		}
	});

	test(`a read-only vector shows text with no boxes, at 4.5:1 (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'vector3-input', theme);
		await page.getByText('readOnly', { exact: true }).click();
		const group = page.getByRole('group', { name: 'Position' }).first();
		const frame = group.locator('[data-field-frame]').first();
		const field = group.getByRole('spinbutton', { name: 'X' });
		await expect(field).toHaveAttribute('readonly');
		await frame.hover();
		await expect.poll(() => styleOf(frame, 'border-top-color')).toBe('rgba(0, 0, 0, 0)');
		expect(await styleOf(frame, 'background-color')).toBe('rgba(0, 0, 0, 0)');
		expect(await styleOf(frame, 'opacity')).toBe('1');
		expect((await boxOf(frame)).height).toBe(26);
		// Beside its letter: with no box, it would read as the next one's.
		expect(await styleOf(field, 'text-align')).toBe('start');
		for (const text of [field, group.locator('[data-slot=number-field-scrubber]').first()]) {
			expect(await contrastOf(text)).toBeGreaterThanOrEqual(4.5);
		}
		await field.focus();
		await expect.poll(() => focusRingOf(frame)).toBe('field');
		await page.getByText('disabled', { exact: true }).click();
		await expect(field).toBeDisabled();
		await expect.poll(() => styleOf(frame, 'border-top-color')).toBe('rgba(0, 0, 0, 0)');
	});
}

test('a number too long for its field ends with an ellipsis', async ({ page }) => {
	await openDocsPage(page, 'vector3-input');
	// 1520.75, in a third of a 14 rem column.
	const x = cardTitled(page, 'In an inspector').getByRole('spinbutton', { name: 'X' }).first();
	const [text, field] = await x.evaluate((input) => [input.scrollWidth, input.clientWidth]);
	expect(text).toBeGreaterThan(field);
	expect(await styleOf(x, 'text-overflow')).toBe('ellipsis');
});

test('the keyboard focus draws the field ring on the field', async ({ page }) => {
	await openDocsPage(page, 'vector3-input');
	const group = page.getByRole('group', { name: 'Position' }).first();
	const x = group.getByRole('spinbutton', { name: 'X' });
	await x.focus();
	await page.keyboard.press('Tab');
	const y = group.getByRole('spinbutton', { name: 'Y' });
	await expect(y).toBeFocused();
	const frame = group.locator('[data-field-frame]').nth(1);
	await expect.poll(() => focusRingOf(frame)).toBe('field');
});

test('dragging an axis letter sideways scrubs its value, and letting it go commits it', async ({
	page
}) => {
	await openDocsPage(page, 'vector3-input');
	const group = page.getByRole('group', { name: 'Position' }).first();
	const letter = group.locator('[data-slot=number-field-scrubber]').first();
	const committed = page.locator('[data-slot=vector3-input-committed]');
	// Four steps of 0.1, from 12.5.
	await dragScrubber(page, letter, 4);
	await expect(page.locator('[data-slot=vector3-input-value]')).toHaveText('12.9, 0, -3.25');
	await expect(committed).toHaveText('Nothing committed');
	await page.mouse.up();
	await expect(committed).toHaveText('Committed x: 12.9');
	await expect(group.getByRole('spinbutton', { name: 'X' })).toBeFocused();
});

test('an axis letter scrubs ten steps at a time with Shift, a tenth with Alt', async ({ page }) => {
	await openDocsPage(page, 'vector3-input');
	const group = page.getByRole('group', { name: 'Position' }).first();
	const letter = group.locator('[data-slot=number-field-scrubber]').first();
	const value = page.locator('[data-slot=vector3-input-value]');
	// Three moves of ten steps of 0.1, from 12.5, then two of a tenth of one, back.
	await dragScrubber(page, letter, 3, { shiftKey: true });
	await expect(value).toHaveText('15.5, 0, -3.25');
	await page.mouse.up();
	await dragScrubber(page, letter, -2, { altKey: true });
	await expect(value).toHaveText('15.48, 0, -3.25');
	await page.mouse.up();
	// The arrows step by their own steps after a drag.
	await group.getByRole('spinbutton', { name: 'X' }).press('ArrowUp');
	await expect(value).toHaveText('15.58, 0, -3.25');
});

test('a number typed before hydration survives it and reaches the value', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'vector3-input');
	const x = page
		.getByRole('group', { name: 'Position' })
		.first()
		.getByRole('spinbutton', { name: 'X' });
	await x.fill('7.5');
	await hydrate();
	await expect(x).toHaveValue('7.5');
	await expect(page.locator('[data-slot=vector3-input-value]')).toHaveText('7.5, 0, -3.25');
	// The field still holds the focus: what is typed next is reported, and leaving it commits.
	await expect(x).toBeFocused();
	await page.keyboard.type('5');
	await expect(page.locator('[data-slot=vector3-input-value]')).toHaveText('7.55, 0, -3.25');
	await page.keyboard.press('Tab');
	await expect(page.locator('[data-slot=vector3-input-committed]')).toHaveText('Committed x: 7.55');
});

test('a number typed before hydration in a field left since is committed', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'vector3-input');
	const x = page
		.getByRole('group', { name: 'Position' })
		.first()
		.getByRole('spinbutton', { name: 'X' });
	await x.fill('7.12345');
	await page.keyboard.press('Tab');
	await hydrate();
	// Formatted with at most 3 fraction digits, as leaving the field after hydration does.
	await expect(x).toHaveValue('7.123');
	await expect(page.locator('[data-slot=vector3-input-value]')).toHaveText('7.123, 0, -3.25');
	await expect(page.locator('[data-slot=vector3-input-committed]')).toHaveText(
		'Committed x: 7.123'
	);
});

test('the same number typed otherwise before hydration commits nothing', async ({ page }) => {
	const committed = page.locator('[data-slot=vector3-input-committed]');
	const hydrate = await openDocsPageBeforeHydration(page, 'vector3-input');
	const none = await committed.textContent();
	const z = page
		.getByRole('group', { name: 'Position' })
		.first()
		.getByRole('spinbutton', { name: 'Z' });
	await z.fill('-3.250');
	await page.keyboard.press('Tab');
	await hydrate();
	await expect(z).toHaveValue('-3.25');
	await expect(committed).toHaveText(none ?? '');
});

/**
 * Browser tests of `InputGroup`, on its docs page: at every size the group's ends have the radius
 * of an `Input` of that size and the addons its text size and padding, the inner corners are
 * square, and a disabled input dims the addons too; an addon alone in its group keeps its four
 * borders; the group is one field: the pointer strengthens every part's border, and the input's
 * focus turns them primary with one soft ring round the group.
 * @module
 */
import { expect, test } from '@playwright/test';
import { cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { tokenColour } from '../../../test/token.js';

/**
 * Each size's radius (`rounded-md` 0.375rem, `rounded-lg` 0.625rem), text size (`text-sm`
 * 0.78125rem, `text-md` 0.875rem) and side padding (`px-2`, `px-2.5`, `px-3.5`), in pixels.
 */
const sizes = [
	{ size: 'sm', radius: '6px', text: '12.5px', padding: '8px' },
	{ size: 'md', radius: '10px', text: '12.5px', padding: '10px' },
	{ size: 'lg', radius: '10px', text: '14px', padding: '14px' }
];

test('the parts follow the group size', async ({ page }) => {
	await openDocsPage(page, 'input-group');
	const groups = cardTitled(page, 'Sizes').locator('[data-slot=input-group]');
	for (const [index, { size, radius, text, padding }] of sizes.entries()) {
		const group = groups.nth(index);
		const start = group.locator('[data-slot=input-addon]').first();
		const end = group.locator('[data-slot=input-addon]').last();
		const input = group.locator('[data-slot=input]');
		expect(await styleOf(start, 'border-top-left-radius'), size).toBe(radius);
		expect(await styleOf(start, 'border-top-right-radius'), size).toBe('0px');
		expect(await styleOf(end, 'border-bottom-right-radius'), size).toBe(radius);
		expect(await styleOf(end, 'border-bottom-left-radius'), size).toBe('0px');
		expect(await styleOf(input, 'border-top-left-radius'), size).toBe('0px');
		expect(await styleOf(input, 'border-top-right-radius'), size).toBe('0px');
		for (const addon of [start, end]) {
			expect(await styleOf(addon, 'font-size'), size).toBe(text);
			expect(await styleOf(addon, 'padding-left'), size).toBe(padding);
		}
		expect(await styleOf(input, 'font-size'), size).toBe(text);
		expect(await styleOf(input, 'padding-left'), size).toBe(padding);
	}
});

test('a disabled input dims the addons too', async ({ page }) => {
	await openDocsPage(page, 'input-group');
	const group = cardTitled(page, 'Disabled').locator('[data-slot=input-group]');
	expect(await styleOf(group.locator('[data-slot=input]'), 'opacity')).toBe('0.5');
	expect(await styleOf(group.locator('[data-slot=input-addon]'), 'opacity')).toBe('0.5');
});

test('an addon alone in its group keeps its four borders', async ({ page }) => {
	await openDocsPage(page, 'input-group');
	const group = cardTitled(page, 'Sizes').locator('[data-slot=input-group]').nth(1);
	// The group, copied with its first addon alone in it.
	const widths = await group.evaluate((element) => {
		const copy = element.cloneNode(true) as HTMLElement;
		const addon = copy.querySelector('[data-slot=input-addon]');
		if (!addon) throw new Error('no addon');
		copy.replaceChildren(addon);
		element.after(copy);
		const style = getComputedStyle(addon);
		const sides = ['left', 'right', 'top', 'bottom'] as const;
		const result = sides.map((side) => style.getPropertyValue(`border-${side}-width`));
		copy.remove();
		return result;
	});
	expect(widths).toEqual(['1px', '1px', '1px', '1px']);
});

test('the group is one field under the pointer and on focus', async ({ page }) => {
	await openDocsPage(page, 'input-group');
	const group = cardTitled(page, 'Sizes').locator('[data-slot=input-group]').nth(1);
	const parts = group.locator('> *');
	const input = group.locator('[data-slot=input]');
	// The addon "@", the input and the addon ".horizon.gg".
	await expect(parts).toHaveCount(3);

	await group.hover();
	const strong = await tokenColour(page, '--border-strong');
	for (const part of await parts.all())
		expect(await styleOf(part, 'border-top-color')).toBe(strong);

	await input.locator('input').focus();
	const primary = await tokenColour(page, '--primary-strong');
	for (const part of await parts.all()) {
		expect(await styleOf(part, 'border-top-color')).toBe(primary);
	}
	// One halo, a 3 px ring at 20%, round the group and not the input.
	expect(await styleOf(group, 'box-shadow')).toMatch(/ \/ 0\.2\) 0px 0px 0px 3px/);
	expect(await styleOf(input, 'box-shadow')).not.toMatch(/ 0px 0px 0px 3px/);
	expect(await styleOf(group, 'border-top-left-radius')).toBe('10px');
});

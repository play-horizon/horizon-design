/**
 * Browser tests of `IconToggle`, on its docs page: every size is a square of a control's side,
 * rounded as a `Button` of that size; a pressed toggle under the pointer keeps its icon at 4.5:1
 * or more against what is behind it, in both themes; and a disabled toggle shows its tooltip with
 * no hover look.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	contrastOf,
	openDocsPage,
	styleOf,
	type Theme,
	pointTo
} from '../../../test/browser.js';

/** Per size: the control scale's height and `Button`'s radius at that size, in pixels. */
const sizes = [
	{ size: 'xs', side: 22, radius: 6 },
	{ size: 'sm', side: 26, radius: 6 },
	{ size: 'md', side: 30, radius: 10 },
	{ size: 'lg', side: 40, radius: 10 },
	{ size: 'xl', side: 52, radius: 14 }
];

test('every size is a square a control high, rounded as a Button', async ({ page }) => {
	await openDocsPage(page, 'icon-toggle');
	for (const { size, side, radius } of sizes) {
		const toggle = cardTitled(page, 'Sizes').getByRole('button', { name: `Bold (${size})` });
		const box = await boxOf(toggle);
		expect(box.width, size).toBe(side);
		expect(box.height, size).toBe(side);
		expect(await styleOf(toggle, 'border-top-left-radius'), size).toBe(`${radius}px`);
	}
});

for (const theme of ['dark', 'light'] as Theme[]) {
	test(`a pressed toggle under the pointer keeps 4.5:1, ${theme}`, async ({ page }) => {
		await openDocsPage(page, 'icon-toggle', theme);
		const toggle = cardTitled(page, 'Toolbar').getByRole('button', { name: 'Italic' });
		await expect(toggle).toHaveAttribute('aria-pressed', 'true');
		await toggle.hover();
		expect(await contrastOf(toggle)).toBeGreaterThanOrEqual(4.5);
	});
}

test('a disabled toggle shows its tooltip, and no hover look', async ({ page }) => {
	await openDocsPage(page, 'icon-toggle');
	for (const name of ['Bold', 'Italic']) {
		const toggle = cardTitled(page, 'Disabled').getByRole('button', { name });
		await page.mouse.move(0, 0);
		expect(await styleOf(toggle, 'opacity'), name).toBe('0.5');
		const background = await styleOf(toggle, 'background-color');
		const border = await styleOf(toggle, 'border-top-color');

		await pointTo(toggle);
		await expect(page.getByRole('tooltip', { name })).toBeVisible();
		expect(await styleOf(toggle, 'cursor'), name).toBe('not-allowed');
		expect(await styleOf(toggle, 'background-color'), name).toBe(background);
		expect(await styleOf(toggle, 'border-top-color'), name).toBe(border);
	}
});

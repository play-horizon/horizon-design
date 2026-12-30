/**
 * Browser tests of `Toggle`, on its docs page: its sizes are the control scale's with `Button`'s
 * radii, and a pressed toggle is tinted, its border taking the full primary colour under the
 * pointer while its text keeps 4.5:1, in both themes.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	colourRgb,
	cardTitled,
	contrastOf,
	isNear,
	openDocsPage,
	styleOf,
	tokenRgb,
	type Theme
} from '../../../test/browser.js';

/** Per size: the control scale's height and `Button`'s radius at that size, in pixels. */
const sizes = [
	{ size: 'xs', height: 22, radius: 6 },
	{ size: 'sm', height: 26, radius: 6 },
	{ size: 'md', height: 30, radius: 10 },
	{ size: 'lg', height: 40, radius: 10 },
	{ size: 'xl', height: 52, radius: 14 }
];

test('every size is a control high, rounded as a Button', async ({ page }) => {
	await openDocsPage(page, 'toggle');
	const card = cardTitled(page, 'Sizes');
	for (const { size, height, radius } of sizes) {
		const toggle = card.getByRole('button', { name: `Size ${size}` });
		expect((await boxOf(toggle)).height, size).toBe(height);
		expect(await styleOf(toggle, 'border-top-left-radius'), size).toBe(`${radius}px`);
	}
});

for (const theme of ['dark', 'light'] as Theme[]) {
	test(`a pressed toggle is tinted, its border full under the pointer, ${theme}`, async ({
		page
	}) => {
		await openDocsPage(page, 'toggle', theme);
		const primary = await tokenRgb(page, '--primary-strong');
		for (const name of ['Default, on', 'Ghost, on']) {
			const toggle = cardTitled(page, 'Variants').getByRole('button', { name });
			await expect(toggle).toHaveAttribute('aria-pressed', 'true');
			await page.mouse.move(0, 0);
			expect(isNear(await colourRgb(page, await styleOf(toggle, 'color')), primary), name).toBe(
				true
			);
			const rest = await styleOf(toggle, 'border-top-color');
			expect(isNear(await colourRgb(page, rest), primary), name).toBe(false);

			await toggle.hover();
			await expect
				.poll(
					async () =>
						isNear(await colourRgb(page, await styleOf(toggle, 'border-top-color')), primary),
					name
				)
				.toBe(true);
			expect(await contrastOf(toggle), name).toBeGreaterThanOrEqual(4.5);
		}
	});
}

/**
 * Browser tests of `GameHero`, on its docs page: at a phone's width (390 px) a long name wraps on two
 * lines of the smaller heading size and the aside goes under the text; in a wide hero it sits beside
 * it; a name that is a link draws its focus ring whole; every block of text keeps its contrast over the picture that is worst for the theme; and the veil
 * that gives it fades with no line the eye finds.
 * @module
 */
import { expect, test } from '@playwright/test';
import Color from 'colorjs.io';
import {
	boxOf,
	isNear,
	openDocsPage,
	pixelAt,
	pixelsOf,
	styleOf,
	tokenRgb
} from '../../../test/browser.js';

test("at a phone's width a long name wraps on two lines", async ({ page }) => {
	await openDocsPage(page, 'game-hero');
	const frame = page.getByTestId('phone-width');
	const heading = frame.getByRole('heading', { level: 1 });
	// text-2xl, a long name's: 1.3125rem of 16 px, 1.15 line height: 24.15 px a line.
	expect(await styleOf(heading, 'font-size')).toBe('21px');
	const box = await boxOf(heading);
	// Two lines, and the padding under the last one: 0.09 em.
	expect(box.height).toBeCloseTo(2 * 24.15 + 0.09 * 21, 0);
	const frameBox = await boxOf(frame);
	// px-4: 16 px from the picture's right edge at the latest.
	expect(box.x + box.width).toBeLessThanOrEqual(frameBox.x + frameBox.width - 16);
	const text = await boxOf(frame.locator('[data-slot=game-hero-text]'));
	const aside = await boxOf(frame.locator('[data-slot=game-hero-aside]'));
	expect(aside.y).toBeGreaterThanOrEqual(text.y + text.height);
});

test('in a wide hero the aside sits beside the text, both at the bottom', async ({ page }) => {
	await page.setViewportSize({ width: 1600, height: 900 });
	await openDocsPage(page, 'game-hero');
	const hero = page.getByTestId('worst-picture');
	const text = await boxOf(hero.locator('[data-slot=game-hero-text]'));
	const aside = await boxOf(hero.locator('[data-slot=game-hero-aside]'));
	expect(aside.x).toBeGreaterThanOrEqual(text.x + text.width);
	expect(aside.y + aside.height).toBeCloseTo(text.y + text.height, 0);
});

test('a linked name draws its focus ring on every side', async ({ page }) => {
	await openDocsPage(page, 'game-hero');
	const link = page.getByTestId('worst-picture').getByRole('link', { name: 'Skyline Parkour' });
	await link.focus();
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Tab');
	await expect(link).toBeFocused();
	const box = await boxOf(link);
	const ring = await tokenRgb(page, '--primary-strong');
	// The ring runs from 2 to 4 px outside the box.
	for (const [side, x, y] of [
		['left', box.x - 3, box.y + box.height / 2],
		['right', box.x + box.width + 3, box.y + box.height / 2],
		['top', box.x + box.width / 2, box.y - 3],
		['bottom', box.x + box.width / 2, box.y + box.height + 3]
	] as const) {
		expect(isNear(await pixelAt(page, x, y), ring), side).toBe(true);
	}
});

// The picture is white in the dark theme and black in the light one.
for (const theme of ['dark', 'light'] as const) {
	test(`the text keeps 4.5:1 over the worst picture (${theme})`, async ({ page }) => {
		await page.setViewportSize({ width: 1600, height: 900 });
		await openDocsPage(page, 'game-hero', theme);
		const hero = page.getByTestId('worst-picture');
		const fromLevels = (levels: number[]) =>
			new Color('srgb', levels.map((level) => level / 255) as [number, number, number]);
		const quiet = fromLevels(await tokenRgb(page, '--fg-2'));
		for (const slot of ['game-hero-text', 'game-hero-aside']) {
			const block = hero.locator(`[data-slot=${slot}]`);
			await block.scrollIntoViewIfNeeded();
			const box = await boxOf(block);
			// The corners of the block, where its veil starts to fade, a pixel clear of the letters.
			for (const x of [box.x + 1, box.x + box.width - 1]) {
				const painted = fromLevels(await pixelAt(page, x, box.y + 1));
				expect(quiet.contrast(painted, 'WCAG21'), `${slot} at ${x}`).toBeGreaterThanOrEqual(4.5);
			}
		}
	});

	for (const direction of [
		{ page: 'ltr', hero: 'ltr' },
		{ page: 'ltr', hero: 'rtl' },
		{ page: 'rtl', hero: 'ltr' }
	]) {
		const directions = `${direction.hero} in ${direction.page}`;
		test(`the veil has no edge over a plain picture (${theme}, ${directions})`, async ({
			page
		}) => {
			await page.setViewportSize({ width: 1600, height: 900 });
			await openDocsPage(page, 'game-hero', theme);
			const hero = page.getByTestId('worst-picture');
			await hero.evaluate((element, value) => {
				document.documentElement.setAttribute('dir', value.page);
				element.setAttribute('dir', value.hero);
			}, direction);
			await hero.scrollIntoViewIfNeeded();
			const box = await boxOf(hero);
			const text = await boxOf(hero.locator('[data-slot=game-hero-text]'));
			// Clear of what is written on it: a column at its left margin, a row above the name.
			const column = { x: Math.ceil(box.x) + 12, y: Math.ceil(box.y) + 24, width: 1 };
			const row = { x: Math.ceil(box.x) + 24, y: Math.floor(text.y) - 24, height: 1 };
			const lines = {
				down: { ...column, height: Math.floor(box.height) - 48 },
				across: { ...row, width: Math.floor(box.width) - 48 }
			};
			for (const [name, area] of Object.entries(lines)) {
				const levels = (await pixelsOf(page, area)).map(([, green]) => green);
				// How much the slope changes from 8 px to the next 8: a straight fade of 8 rem that starts at
				// once changes it by 12 levels there, a slow start by one or two.
				const turns = levels
					.slice(16)
					.map((level, index) =>
						Math.abs(level - 2 * (levels[index + 8] ?? 0) + (levels[index] ?? 0))
					);
				expect(Math.max(...turns), name).toBeLessThanOrEqual(5);
			}
		});
	}
}

/**
 * Browser tests of `PlayerCount`, on its docs page: a long inline label wraps inside its column,
 * the count kept whole and the dot centred on the first line; both variants are as wide as their
 * content in a flex column or a grid that would stretch them, unless their classes say otherwise; and
 * over art, the dot has the same colour in both themes.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, insetsOf, layOutStretching, openDocsPage, styleOf } from '../../../test/browser.js';

test('a long inline label wraps inside its column, the dot on its first line', async ({ page }) => {
	await openDocsPage(page, 'player-count');
	const column = page.getByTestId('long-label');
	const count = column.locator('[data-slot=player-count]');
	// w-40: 10rem of 16 px.
	expect((await boxOf(count)).width).toBeLessThanOrEqual(160);
	const text = count.locator('[data-slot=player-count-text]');
	const lineHeight = Number.parseFloat(await styleOf(text, 'line-height'));
	const textBox = await boxOf(text);
	// Two lines or more: taller than one and a half.
	expect(textBox.height).toBeGreaterThan(1.5 * lineHeight);
	expect(textBox.x + textBox.width).toBeLessThanOrEqual((await boxOf(column)).x + 160);
	// The count stays on one line: one box.
	expect(await text.locator('b').evaluate((element) => element.getClientRects().length)).toBe(1);
	const dot = await boxOf(count.locator('[data-slot=player-count-dot]'));
	expect(dot.y + dot.height / 2).toBeCloseTo(textBox.y + lineHeight / 2, 0);
});

test('it is as wide as its content in a flex column or a grid', async ({ page }) => {
	await openDocsPage(page, 'player-count');
	const column = page.getByTestId('column');
	const [inline, overlay, stretched] = [0, 1, 2].map((nth) =>
		column.locator('[data-slot=player-count]').nth(nth)
	);
	for (const layout of ['column', 'grid'] as const) {
		await layOutStretching(column, layout);
		// Inline: the dot at one end, the text at the other.
		const text = inline.locator('[data-slot=player-count-text]');
		const aroundInline = await insetsOf(
			inline,
			inline.locator('[data-slot=player-count-dot]'),
			text
		);
		expect(aroundInline.left, layout).toBeCloseTo(0, 1);
		expect(aroundInline.right, layout).toBeCloseTo(0, 1);
		// Over art: 7 px of padding (px-1.75) at each end.
		const aroundOverlay = await insetsOf(
			overlay,
			overlay.locator('[data-slot=player-count-dot]'),
			overlay.getByText('988', { exact: true })
		);
		expect(aroundOverlay.left, layout).toBeCloseTo(7, 1);
		expect(aroundOverlay.right, layout).toBeCloseTo(7, 1);
		expect((await boxOf(stretched)).width, layout).toBe(320);
	}
});

test('over art, the dot has the same colour in both themes', async ({ page }) => {
	const dot = page.locator('[data-variant=overlay] [data-slot=player-count-dot]').first();
	await openDocsPage(page, 'player-count');
	const dark = await styleOf(dot, 'background-color');
	await openDocsPage(page, 'player-count', 'light');
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	expect(await styleOf(dot, 'background-color')).toBe(dark);
});

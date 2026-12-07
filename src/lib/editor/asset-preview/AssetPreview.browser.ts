/**
 * Browser tests of `AssetPreview`, on its docs page, in both themes: a picture fits inside the box
 * without cropping; a sound (a 3-second Ogg Opus tone) loads its length, plays in the browser's
 * audio element and seeks with its slider; the page's renderer draws the turntable on the canvas,
 * turned by the keyboard and by a drag; a failing renderer and a broken picture say so; and the
 * texts keep 4.5:1.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	contrastOf,
	isNear,
	openDocsPage,
	pixelAt,
	tokenRgb,
	type Theme
} from '../../../test/browser.js';

test('a picture fits inside the box without cropping', async ({ page }) => {
	await openDocsPage(page, 'asset-preview');
	const preview = cardTitled(page, 'A picture').locator('[data-slot=asset-preview]');
	const image = preview.getByRole('img', { name: 'Frost' });
	await expect(image).toBeVisible();
	await expect(preview.locator('[data-slot=skeleton]')).toHaveCount(0);
	const box = await boxOf(preview);
	const shown = await image.evaluate((element: HTMLImageElement) => ({
		fit: getComputedStyle(element).objectFit,
		ratio: element.naturalWidth / element.naturalHeight
	}));
	expect(shown.fit).toBe('contain');
	// The art is 16:9, as the box (inside its 1 px border) is.
	expect(shown.ratio).toBeCloseTo(16 / 9, 2);
	expect((box.width - 2) / (box.height - 2)).toBeCloseTo(16 / 9, 1);
});

test("a sound loads its length, plays in the browser's audio element and seeks", async ({
	page
}) => {
	await openDocsPage(page, 'asset-preview');
	const preview = cardTitled(page, 'A sound').locator('[data-slot=asset-preview]');
	const position = preview.locator('[data-slot=asset-preview-position]');
	const length = preview.locator('[data-slot=asset-preview-length]');
	await expect(length).toHaveText('0:03');
	await expect(position).toHaveText('0:00');
	await preview.getByRole('button', { name: 'Play' }).click();
	await expect(preview.getByRole('button', { name: 'Pause' })).toBeVisible();
	await preview.getByRole('button', { name: 'Pause' }).click();
	await expect(preview.getByRole('button', { name: 'Play' })).toBeVisible();
	await preview.getByRole('slider', { name: 'Position' }).focus();
	await page.keyboard.press('End');
	await expect(position).toHaveText('0:03');
	expect(
		await preview.locator('audio').evaluate((audio: HTMLAudioElement) => audio.currentTime)
	).toBeCloseTo(3.0065, 2);
});

test("the page's renderer draws the turntable, turned by the keyboard and a drag", async ({
	page
}) => {
	await openDocsPage(page, 'asset-preview');
	const turntable = cardTitled(page, 'A turntable').getByRole('slider', { name: 'Rotation' });
	await expect(turntable).toHaveAttribute('tabindex', '0');
	await turntable.scrollIntoViewIfNeeded();
	// At 0°, the cube's front face is a square of half the box's height, centred: its left edge
	// runs through the box's middle height.
	const canvas = await boxOf(turntable.locator('canvas'));
	const scale = Math.min(canvas.width, canvas.height) / 4;
	const primary = await tokenRgb(page, '--primary');
	// The line is antialiased: one of the pixels across it is drawn in the full colour.
	const across = await Promise.all(
		[-2, -1, 0, 1, 2].map((offset) =>
			pixelAt(page, canvas.x + canvas.width / 2 - scale + offset, canvas.y + canvas.height / 2)
		)
	);
	expect(
		across.some((pixel) => isNear(pixel, primary, 12)),
		String(across)
	).toBe(true);
	await turntable.focus();
	await page.keyboard.press('ArrowRight');
	await expect(turntable).toHaveAttribute('aria-valuetext', '15 degrees');
	// A drag of a quarter of the width turns it a quarter turn.
	await page.mouse.move(canvas.x + canvas.width / 2, canvas.y + canvas.height / 2);
	await page.mouse.down();
	await page.mouse.move(canvas.x + canvas.width * 0.75, canvas.y + canvas.height / 2, {
		steps: 4
	});
	await page.mouse.up();
	await expect(turntable).toHaveAttribute('aria-valuenow', '105');
});

for (const theme of ['dark', 'light'] as Theme[]) {
	test(`failures say so, and the texts keep 4.5:1 (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'asset-preview', theme);
		for (const title of ['A failing renderer', 'A broken picture']) {
			const failure = cardTitled(page, title).locator('[data-slot=asset-preview-failure]');
			await expect(failure).toHaveText("The preview couldn't load.");
			expect(await contrastOf(failure)).toBeGreaterThanOrEqual(4.5);
		}
		const length = cardTitled(page, 'A sound').locator('[data-slot=asset-preview-length]');
		await expect(length).toHaveText('0:03');
		expect(await contrastOf(length)).toBeGreaterThanOrEqual(4.5);
	});
}

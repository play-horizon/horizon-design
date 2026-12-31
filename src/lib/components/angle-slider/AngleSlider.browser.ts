/**
 * Browser tests of `AngleSlider`, on its docs page, in both variants: a press on the dial or the
 * ring turns it to the pointer, a drag keeps the needle or the thumb under the pointer, a disabled
 * slider is dimmed by half, a disabled or read-only ring's dot ignores the pointer, which
 * changes no dot it only lies over, the keyboard (and only it) draws the control focus ring around it, and a ring writes its value only where its
 * thumb can't cover it.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boxOf, cardTitled, focusRingOf, openDocsPage, styleOf } from '../../../test/browser.js';

/** The centre of the slider's dial or ring, in CSS pixels, once scrolled into view. */
async function centreOf(slider: Locator) {
	const control = slider.locator('[data-slot=angle-slider-control]');
	await control.scrollIntoViewIfNeeded();
	const box = await boxOf(control);
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** The first ring of the Rings card: 160 px across, a 10 px ring, at 40 to start with. */
function largeRing(page: Page) {
	return cardTitled(page, 'Rings').locator('[data-slot=angle-slider]').first();
}

/** The last dial of the Dials card: 160 px across, at 300 to start with. */
function largeDial(page: Page) {
	return cardTitled(page, 'Dials').locator('[data-slot=angle-slider]').last();
}

test('a press on the ring moves the thumb there', async ({ page }) => {
	await openDocsPage(page, 'angle-slider');
	const slider = largeRing(page);
	const centre = await centreOf(slider);
	// The middle of the ring is 75 px from the centre: 80 px, less half the 10 px ring.
	await page.mouse.click(centre.x + 75, centre.y);
	await expect(slider.getByRole('slider')).toHaveAttribute('aria-valuenow', '90');
	await page.mouse.click(centre.x, centre.y + 75);
	await expect(slider.getByRole('slider')).toHaveAttribute('aria-valuenow', '180');
});

test('a press on the dial, needle included, turns it to the pointer', async ({ page }) => {
	await openDocsPage(page, 'angle-slider');
	const slider = largeDial(page);
	const centre = await centreOf(slider);
	await page.mouse.click(centre.x + 40, centre.y);
	await expect(slider.getByRole('slider')).toHaveAttribute('aria-valuenow', '90');
	// On the needle itself, now pointing right: a press further out on it stays at 90.
	await page.mouse.click(centre.x + 60, centre.y);
	await expect(slider.getByRole('slider')).toHaveAttribute('aria-valuenow', '90');
	await page.mouse.click(centre.x - 30, centre.y);
	await expect(slider.getByRole('slider')).toHaveAttribute('aria-valuenow', '270');
});

for (const [name, slider, radius] of [
	['ring', largeRing, 75],
	['dial', largeDial, 50]
] as const) {
	test(`a drag keeps the ${name}'s angle under the pointer`, async ({ page }) => {
		await openDocsPage(page, 'angle-slider');
		const control = slider(page);
		const centre = await centreOf(control);
		await page.mouse.move(centre.x, centre.y - radius);
		await page.mouse.down();
		await expect(control.getByRole('slider')).toHaveAttribute('aria-valuenow', '0');
		await page.mouse.move(centre.x + radius, centre.y, { steps: 4 });
		await expect(control.getByRole('slider')).toHaveAttribute('aria-valuenow', '90');
		await page.mouse.move(centre.x, centre.y + radius, { steps: 4 });
		await expect(control.getByRole('slider')).toHaveAttribute('aria-valuenow', '180');
		await page.mouse.move(centre.x - radius, centre.y, { steps: 4 });
		await page.mouse.up();
		await expect(control.getByRole('slider')).toHaveAttribute('aria-valuenow', '270');
	});
}

test('a disabled slider is dimmed by half, in both variants', async ({ page }) => {
	await openDocsPage(page, 'angle-slider');
	const sliders = cardTitled(page, 'States').locator('[data-slot=angle-slider][data-disabled]');
	await expect(sliders).toHaveCount(2);
	for (const slider of await sliders.all()) {
		expect(await styleOf(slider, 'opacity')).toBe('0.5');
	}
});

test("the pointer over the ring's dot changes nothing around it, a press does", async ({
	page
}) => {
	await openDocsPage(page, 'angle-slider');
	const dot = largeRing(page).locator('[data-slot=angle-slider-ring-thumb]');
	const resting = await styleOf(dot, 'box-shadow');
	await dot.hover();
	expect(await dot.evaluate((element) => element.matches(':hover'))).toBe(true);
	expect(await styleOf(dot, 'box-shadow')).toBe(resting);
	await page.mouse.down();
	await expect.poll(() => styleOf(dot, 'box-shadow')).not.toBe(resting);
	await page.mouse.up();
});

test('a disabled or read-only ring leaves its dot to the pointer, which turns nothing', async ({
	page
}) => {
	await openDocsPage(page, 'angle-slider');
	const card = cardTitled(page, 'States');
	const dot = (name: string) =>
		card
			.locator('[data-slot=angle-slider]')
			.filter({ has: page.getByRole('slider', { name: `${name} hue` }) })
			.locator('[data-slot=angle-slider-ring-thumb]');
	expect(await styleOf(dot('Disabled'), 'pointer-events')).toBe('none');
	expect(await styleOf(dot('Read-only'), 'pointer-events')).toBe('none');
	expect(await styleOf(dot('Invalid'), 'pointer-events')).toBe('auto');
	// A drag from the read-only ring's dot, at 210 degrees, a quarter turn on: the angle stays.
	const readOnly = dot('Read-only');
	await readOnly.scrollIntoViewIfNeeded();
	const box = await boxOf(readOnly);
	const ringThumb = card.getByRole('slider', { name: 'Read-only hue' });
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	const ringBefore = await styleOf(readOnly, 'box-shadow');
	await page.mouse.down();
	await page.mouse.move(box.x - 40, box.y - 40, { steps: 4 });
	await page.mouse.up();
	await expect(ringThumb).toHaveAttribute('aria-valuenow', '210');
	expect(await styleOf(readOnly, 'box-shadow')).toBe(ringBefore);
});

test('the keyboard draws the control focus ring around it, a press none', async ({ page }) => {
	await openDocsPage(page, 'angle-slider');
	for (const slider of [largeDial(page), largeRing(page)]) {
		const thumb = slider.getByRole('slider');
		const centre = await centreOf(slider);
		await page.mouse.click(centre.x + 30, centre.y);
		await expect(thumb).toBeFocused();
		// Ark focuses the thumb again in the frame after the press: a Tab pressed before it would
		// lose the focus to the thumb.
		await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
		expect(await focusRingOf(thumb)).toBeNull();
		await page.keyboard.press('Tab');
		await page.keyboard.press('Shift+Tab');
		await expect(thumb).toBeFocused();
		await expect.poll(() => focusRingOf(thumb)).toBe('control');
		// The ring is drawn around the whole dial or ring: the thumb is as wide as the control.
		const control = await boxOf(slider.locator('[data-slot=angle-slider-control]'));
		expect((await boxOf(thumb)).width).toBeGreaterThanOrEqual(control.width);
	}
});

test('a ring writes its value only clear of the thumb, wherever the thumb is', async ({ page }) => {
	await openDocsPage(page, 'angle-slider');
	const sliders = cardTitled(page, 'Rings').locator('[data-slot=angle-slider]');
	// 160 px with a 10 px ring and an 18 px thumb, then 120 px with a 6 px ring and a 16 px thumb:
	// the thumb's inner edge is 66 px, then 49 px, from the centre.
	for (const [index, clearRadius] of [
		[0, 66],
		[1, 49]
	]) {
		const slider = sliders.nth(index);
		const centre = await centreOf(slider);
		const value = await boxOf(slider.locator('[data-slot=angle-slider-value]'));
		const corner = Math.hypot(
			Math.max(centre.x - value.x, value.x + value.width - centre.x),
			Math.max(centre.y - value.y, value.y + value.height - centre.y)
		);
		expect(corner).toBeLessThanOrEqual(clearRadius);
	}
	// 56 px with a 10 px ring and an 18 px thumb: a 28 px circle, too small for "135°".
	const small = sliders.nth(3);
	await expect(small.locator('[data-slot=angle-slider-value]')).toHaveCount(0);
	await expect(small.getByRole('slider')).toHaveAttribute('aria-valuetext', '135°');
});

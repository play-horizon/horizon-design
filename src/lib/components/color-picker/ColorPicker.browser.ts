/**
 * Browser tests of `ColorPicker`, on its docs page: the hue and alpha thumbs are centred on their
 * tracks, the presets are 24 px squares (eight of them as two) with the chosen one ringed, the
 * values and their copy buttons fit the popover, a disabled picker dims its label, its field and
 * its trigger by half, the hex field and the trigger are controls of the picker's size and the
 * popover's fields small ones, and the keyboard draws the field ring on the hex fields and the
 * control ring on the trigger and a swatch, the chosen one's ring turning from the text colour to the focus ring's. A
 * hex typed before the page hydrates is committed by hydration when the field was left, and kept as
 * typed while the field still has the focus. A drag in the area, a hex typed as the focus leaves and
 * a hex typed before the page hydrates each report their end. In a short window the popover stays inside
 * it, and scrolls to its last preset and to the
 * area's thumb as the keyboard moves it.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	focusRingOf,
	openDocsPage,
	styleOf,
	useTouchDensity
} from '../../../test/browser.js';
import { openDocsPageBeforeHydration } from '../../../test/hydration.js';

/** Opens the picker `picker` and resolves with its popover, once its opening animation has ended. */
async function openPicker(page: Page, picker: Locator): Promise<Locator> {
	await picker.locator('[data-part=trigger]').click();
	const content = page.locator('[data-slot=color-picker-content][data-state=open]');
	await content.waitFor();
	// Measured where it rests: its zoom-in (even cut short under reduced motion) scales it until it
	// ends.
	await content.evaluate((element) =>
		Promise.all(element.getAnimations().map((animation) => animation.finished))
	);
	return content;
}

test('the hue and alpha thumbs are centred on their tracks', async ({ page }) => {
	await openDocsPage(page, 'color-picker');
	const content = await openPicker(page, page.locator('[data-slot=color-picker]').first());
	for (const channel of ['hue', 'alpha']) {
		const slider = content.locator(`[data-part=channel-slider][data-channel=${channel}]`);
		const track = await boxOf(slider.locator('[data-part=channel-slider-track]'));
		const thumb = await boxOf(slider.locator('[data-part=channel-slider-thumb]'));
		expect(thumb.y + thumb.height / 2, channel).toBeCloseTo(track.y + track.height / 2, 1);
	}
	// The alpha is 1: its thumb's centre is on the track's end.
	const alpha = content.locator('[data-part=channel-slider][data-channel=alpha]');
	const track = await boxOf(alpha.locator('[data-part=channel-slider-track]'));
	const thumb = await boxOf(alpha.locator('[data-part=channel-slider-thumb]'));
	expect(thumb.x + thumb.width / 2).toBeCloseTo(track.x + track.width, 1);
});

test('the presets are 24 px squares, however many, the chosen one ringed', async ({ page }) => {
	await openDocsPage(page, 'color-picker');
	// The playground's eight presets, then the two of "Two presets".
	for (const [picker, count] of [
		[page.locator('[data-slot=color-picker]').first(), 8],
		[cardTitled(page, 'Variants').locator('[data-slot=color-picker]').nth(3), 2]
	] as const) {
		const content = await openPicker(page, picker);
		const swatches = content.locator('[data-slot=color-picker-swatch]');
		await expect(swatches).toHaveCount(count);
		for (const swatch of await swatches.all()) {
			const box = await boxOf(swatch);
			expect([box.width, box.height]).toEqual([24, 24]);
		}
		await page.keyboard.press('Escape');
		await content.waitFor({ state: 'hidden' });
	}
	// Two presets, white chosen.
	const content = await openPicker(
		page,
		cardTitled(page, 'Variants').locator('[data-slot=color-picker]').nth(3)
	);
	const chosen = content.locator('[data-slot=color-picker-swatch][data-state=checked]');
	const other = content.locator('[data-slot=color-picker-swatch][data-state=unchecked]');
	await expect(chosen).toHaveAttribute('data-value', '#FFFFFF');
	expect(await styleOf(chosen, 'box-shadow')).not.toBe(await styleOf(other, 'box-shadow'));
});

test('the values and their copy buttons fit the popover', async ({ page }) => {
	await openDocsPage(page, 'color-picker');
	const content = await openPicker(page, page.locator('[data-slot=color-picker]').first());
	const popover = await boxOf(content);
	const buttons = content.locator('[data-slot=color-picker-formats] [data-slot=clipboard-trigger]');
	await expect(buttons).toHaveCount(3);
	for (const button of await buttons.all()) {
		const box = await boxOf(button);
		// Inside the popover's 16 px padding and 1 px border.
		expect(box.x + box.width).toBeLessThanOrEqual(popover.x + popover.width - 17);
	}
});

test('a disabled picker dims its label, its field and its trigger by half, once', async ({
	page
}) => {
	await openDocsPage(page, 'color-picker');
	const picker = cardTitled(page, 'Variants').locator('[data-slot=color-picker]').last();
	expect(await styleOf(picker.locator('[data-part=label]'), 'opacity')).toBe('0.5');
	expect(await styleOf(picker.locator('[data-part=control]'), 'opacity')).toBe('1');
	expect(await styleOf(picker.locator('[data-slot=color-picker-hex]'), 'opacity')).toBe('0.5');
	expect(await styleOf(picker.locator('[data-part=trigger]'), 'opacity')).toBe('0.5');
});

test('the hex field and the trigger are 30 px high, the popover fields 26', async ({ page }) => {
	await openDocsPage(page, 'color-picker');
	const picker = page.locator('[data-slot=color-picker]').first();
	expect((await boxOf(picker.locator('[data-slot=color-picker-hex]'))).height).toBe(30);
	const trigger = await boxOf(picker.locator('[data-part=trigger]'));
	expect([trigger.width, trigger.height]).toEqual([30, 30]);
	const content = await openPicker(page, picker);
	expect((await boxOf(content.locator('[data-slot=color-picker-hex]'))).height).toBe(26);
	const alpha = content.locator('[data-part=channel-input][data-channel=alpha]');
	expect((await boxOf(alpha)).height).toBe(26);
	// The field recipe: a sunken box with a border and no shadow.
	expect(await styleOf(alpha, 'box-shadow')).toBe('none');
});

test('the hex field and the trigger are as high as the size says', async ({ page }) => {
	await openDocsPage(page, 'color-picker');
	const pickers = cardTitled(page, 'Sizes').locator('[data-slot=color-picker]');
	await expect(pickers).toHaveCount(3);
	for (const [index, height] of [26, 30, 40].entries()) {
		const picker = pickers.nth(index);
		expect((await boxOf(picker.locator('[data-slot=color-picker-hex]'))).height).toBe(height);
		const trigger = await boxOf(picker.locator('[data-part=trigger]'));
		expect([trigger.width, trigger.height]).toEqual([height, height]);
	}
});

test('the keyboard draws the field ring on the hex fields, the control ring elsewhere', async ({
	page
}) => {
	await openDocsPage(page, 'color-picker');
	const picker = cardTitled(page, 'Variants').locator('[data-slot=color-picker]').nth(3);
	const hex = picker.locator('[data-slot=color-picker-hex]');
	await hex.focus();
	await expect.poll(() => focusRingOf(hex)).toBe('field');
	const trigger = picker.locator('[data-part=trigger]');
	await page.keyboard.press('Tab');
	await expect(trigger).toBeFocused();
	await expect.poll(() => focusRingOf(trigger)).toBe('control');

	const content = await openPicker(page, picker);
	const popoverHex = content.locator('[data-slot=color-picker-hex]');
	await popoverHex.focus();
	await expect.poll(() => focusRingOf(popoverHex)).toBe('field');
	const alpha = content.locator('[data-part=channel-input][data-channel=alpha]');
	await alpha.focus();
	await expect.poll(() => focusRingOf(alpha)).toBe('field');
	// The chosen swatch is ringed in the text colour, not the focus ring's colour, until focused.
	const chosen = content.locator('[data-slot=color-picker-swatch][data-state=checked]');
	expect(await focusRingOf(chosen)).toBeNull();
	await chosen.focus();
	await expect.poll(() => focusRingOf(chosen)).toBe('control');
});

test('a hex typed before hydration is committed if left, kept as typed if focused', async ({
	page
}) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'color-picker');
	const left = page.getByRole('textbox', { name: 'All formats and presets Hex' });
	const focused = page.getByRole('textbox', { name: 'Hex and RGBA, no presets Hex' });
	await left.fill('#123456');
	await focused.fill('#abc');
	await hydrate();
	await expect(left).toHaveValue('#123456FF');
	await expect(focused).toHaveValue('#abc');
	await expect(focused).toBeFocused();
	await focused.press('Enter');
	await expect(focused).toHaveValue('#AABBCCFF');
});

test('a drag, a typed hex and one typed before hydration report their end', async ({ page }) => {
	const hydrate = await openDocsPageBeforeHydration(page, 'color-picker');
	const field = page.getByRole('textbox', { name: 'Material colour Hex' });
	const committed = (color: string) => page.getByText(`Committed: ${color}`, { exact: true });
	await field.fill('#123456');
	await field.blur();
	await hydrate();
	await expect(committed('#123456FF')).toBeVisible();

	await field.fill('#ff0000');
	await expect(committed('#123456FF')).toBeVisible();
	await field.blur();
	await expect(committed('#FF0000FF')).toBeVisible();

	const content = await openPicker(page, page.locator('[data-slot=color-picker]').first());
	const area = await boxOf(content.locator('[data-part=area]'));
	await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2);
	await page.mouse.down();
	// The bottom of the area is black, wherever the pointer is along it.
	await page.mouse.move(area.x + area.width / 2, area.y + area.height + 20, { steps: 4 });
	await expect(committed('#FF0000FF')).toBeVisible();
	await page.mouse.up();
	await expect(committed('#000000FF')).toBeVisible();

	// A hex being typed is taken as a press on a slider takes the focus, before the press.
	await content.locator('[data-slot=color-picker-hex]').fill('#336699');
	const alpha = await boxOf(content.locator('[data-part=channel-slider][data-channel=alpha]'));
	await page.mouse.click(alpha.x + alpha.width / 2, alpha.y + alpha.height / 2);
	await expect(committed('#33669980')).toBeVisible();
});

for (const density of ['pointer', 'touch']) {
	test(`the popover scrolls inside a short window (${density})`, async ({ page }) => {
		await page.setViewportSize({ width: 960, height: 540 });
		await openDocsPage(page, 'color-picker');
		if (density === 'touch') await useTouchDensity(page);
		const content = await openPicker(page, page.locator('[data-slot=color-picker]').first());
		const box = await boxOf(content);
		expect(box.y).toBeGreaterThanOrEqual(0);
		expect(box.y + box.height).toBeLessThanOrEqual(540);
		// What is in it keeps its height, 9 rem for the area, and its width.
		const area = content.locator('[data-part=area]');
		expect((await boxOf(area)).height).toBe(144);
		expect(await content.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
		for (const part of [content.locator('[data-slot=color-picker-swatch]').last(), area]) {
			await part.scrollIntoViewIfNeeded();
			const { y, height } = await boxOf(part);
			expect(y).toBeGreaterThanOrEqual(box.y);
			expect(y + height).toBeLessThanOrEqual(box.y + box.height);
		}
	});
}

test("the area's thumb stays in view as the arrows move it in a short window", async ({ page }) => {
	await page.setViewportSize({ width: 960, height: 300 });
	await openDocsPage(page, 'color-picker');
	const content = await openPicker(page, page.locator('[data-slot=color-picker]').first());
	const box = await boxOf(content);
	const area = content.locator('[data-part=area]');
	const thumb = content.locator('[data-part=area-thumb]');
	await thumb.focus();
	// At the right edge, half of the thumb is out of the area, which must not scroll to it.
	for (let step = 0; step < 11; step++) await page.keyboard.press('Shift+ArrowRight');
	// Ten steps of a tenth, to the bottom of the area, then back to its top.
	for (const [key, value] of [
		['Shift+ArrowDown', 'brightness 0'],
		['Shift+ArrowUp', 'brightness 100']
	]) {
		for (let step = 0; step < 11; step++) await page.keyboard.press(key);
		await expect(thumb).toHaveAttribute('aria-valuetext', new RegExp(`${value}$`));
		await expect
			.poll(async () => {
				const { y, height } = await boxOf(thumb);
				return y >= box.y && y + height <= box.y + box.height;
			})
			.toBe(true);
		expect(await area.evaluate((element) => [element.scrollLeft, element.scrollTop])).toEqual([
			0, 0
		]);
	}
});

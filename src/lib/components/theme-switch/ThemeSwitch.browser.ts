/**
 * Browser tests of `ThemeSwitch`, on its docs page: at both sizes the track is as high as the
 * control scale says, the buttons sit 4 px inside it, the track, the thumb and the buttons are
 * fully round, and the thumb sits on the chosen button; the track is sunken and the thumb a
 * surface, the look of every segmented track, and a button the keyboard reaches draws the kit's
 * control ring; a switch alone under the touch density (on itself) has 48 px buttons, each a
 * target of its own, with the ring around the button; under the tv density the buttons are as
 * high as a control, in rem, growing with the root font size from 48 px, the thumb still on the
 * chosen one.
 * @module
 */
import { expect, test, type Locator } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	colourRgb,
	hasControlRing,
	isNear,
	openDocsPage,
	styleOf,
	tokenRgb,
	undersizedTargets,
	useDensity
} from '../../../test/browser.js';

/** The control scale's height of each size, in pixels (scale.css), in the "Sizes" card's order. */
const heights = [
	{ size: 'md', height: 30 },
	{ size: 'sm', height: 26 }
];

/** Expects `element` to be fully round: a radius of at least half its height, on a square or pill. */
async function expectRound(element: Locator, name: string): Promise<void> {
	const { height } = await boxOf(element);
	const radius = Number.parseFloat(await styleOf(element, 'border-top-left-radius'));
	expect(radius, name).toBeGreaterThanOrEqual(height / 2);
}

test('the track, the thumb and the buttons are round, on the control scale', async ({ page }) => {
	await openDocsPage(page, 'theme-switch');
	const switches = cardTitled(page, 'Sizes').locator('[data-slot=theme-switch]');
	for (const [index, { size, height }] of heights.entries()) {
		const track = switches.nth(index);
		expect((await boxOf(track)).height, size).toBe(height);
		await expectRound(track, `${size} track`);
		await expectRound(track.locator('[data-slot=theme-switch-indicator]'), `${size} thumb`);
		const buttons = track.locator('[data-slot=theme-switch-button]');
		await expect(buttons).toHaveCount(3);
		for (const button of await buttons.all()) {
			const box = await boxOf(button);
			// The track's height less its 1 px border and 3 px padding at both ends.
			expect(box.height, `${size} button`).toBe(height - 8);
			expect(box.width, `${size} button`).toBe(box.height);
			await expectRound(button, `${size} button`);
		}
	}
});

test('the thumb is centred on the chosen button', async ({ page }) => {
	await openDocsPage(page, 'theme-switch');
	const switches = cardTitled(page, 'Sizes').locator('[data-slot=theme-switch]');
	await switches.first().getByRole('button', { name: 'Light' }).click();
	for (const [index, { size }] of heights.entries()) {
		const track = switches.nth(index);
		const chosen = await boxOf(track.getByRole('button', { name: 'Light' }));
		await expect(track.getByRole('button', { name: 'Light' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		const thumb = await boxOf(track.locator('[data-slot=theme-switch-indicator]'));
		expect(thumb.x + thumb.width / 2, size).toBeCloseTo(chosen.x + chosen.width / 2, 1);
		expect(thumb.y + thumb.height / 2, size).toBeCloseTo(chosen.y + chosen.height / 2, 1);
		expect(thumb.width, size).toBeCloseTo(chosen.width, 1);
	}
});

test('a sunken track, a surface thumb and the control ring', async ({ page }) => {
	await openDocsPage(page, 'theme-switch');
	const track = cardTitled(page, 'Sizes').locator('[data-slot=theme-switch]').first();
	const thumb = track.locator('[data-slot=theme-switch-indicator]');
	const fill = async (element: Locator) =>
		colourRgb(page, await styleOf(element, 'background-color'));
	expect(isNear(await fill(track), await tokenRgb(page, '--sunken'))).toBe(true);
	expect(isNear(await fill(thumb), await tokenRgb(page, '--surface'))).toBe(true);

	const system = track.getByRole('button', { name: 'System' });
	await system.focus();
	await page.keyboard.press('Tab');
	await page.keyboard.press('Shift+Tab');
	await expect(system).toBeFocused();
	expect(await hasControlRing(system)).toBe(true);
});

test('a switch alone under the touch density has 48 px buttons, each its own target', async ({
	page
}) => {
	await openDocsPage(page, 'theme-switch');
	const sizes = cardTitled(page, 'Sizes');
	const track = cardTitled(page, '48 px targets').locator('[data-slot=theme-switch]');
	// Without the density, the switches' buttons are smaller than 48 px.
	expect(await undersizedTargets(sizes)).not.toEqual([]);
	expect(await undersizedTargets(track)).toEqual([]);
	// 48 px buttons in the track's 1 px border and 3 px padding.
	expect((await boxOf(track)).height).toBe(56);
	const buttons = await track.getByRole('button').all();
	for (const button of buttons) {
		const box = await boxOf(button);
		expect([box.width, box.height]).toEqual([48, 48]);
	}
	// From the last button of the card before, the `sm` switch's Light.
	await sizes.getByRole('button', { name: 'Light' }).last().focus();
	await page.keyboard.press('Tab');
	await expect(buttons[0]).toBeFocused();
	expect(await hasControlRing(buttons[0])).toBe(true);
});

/**
 * Under the tv density, each size's button is the control height, `md` max(1.625 rem, 48 px) and
 * `sm` max(1.5 rem, 48 px), and its icon 1 rem at `md`, 0.875 rem at `sm`; the track adds its
 * 0.1875 rem padding and 1 px border at both ends. At the browser's 16 px root font size the
 * buttons are 48 px (26 and 24 px fall below it), the tracks 48 + 6 + 2 = 56 px; at 32 px the
 * buttons are 52 and 48 px, the icons 32 and 28 px, the tracks 52 + 12 + 2 = 66 and
 * 48 + 12 + 2 = 62 px.
 */
const tvSizes = [
	{ rootFontSize: 16, button: [48, 48], icon: [16, 14], track: [56, 56] },
	{ rootFontSize: 32, button: [52, 48], icon: [32, 28], track: [66, 62] }
];

test('under the tv density the buttons grow with the root font size, from 48 px', async ({
	page
}) => {
	// A 1080p window, as a TV app lays itself out: at a 32 px root font size it is 60 rem wide, so
	// the docs site keeps its wide layout (below its `md` breakpoint, 48 rem, it would lay the page
	// out again under the measures).
	await page.setViewportSize({ width: 1920, height: 1080 });
	await openDocsPage(page, 'theme-switch');
	const sizes = cardTitled(page, 'Sizes');
	const switches = sizes.locator('[data-slot=theme-switch]');
	for (const { rootFontSize, button, icon, track } of tvSizes) {
		await useDensity(page, 'tv', rootFontSize);
		for (const [index, { size }] of heights.entries()) {
			const name = `${size} at ${rootFontSize} px`;
			const theme = switches.nth(index);
			expect((await boxOf(theme)).height, name).toBe(track[index]);
			for (const each of await theme.locator('[data-slot=theme-switch-button]').all()) {
				const box = await boxOf(each);
				expect([box.width, box.height], name).toEqual([button[index], button[index]]);
				const svg = await boxOf(each.locator('svg'));
				expect(svg.width, name).toBe(icon[index]);
			}
		}
		expect(await undersizedTargets(sizes)).toEqual([]);
	}

	// The thumb slides to the chosen button, at its size.
	const theme = switches.first();
	const light = theme.getByRole('button', { name: 'Light' });
	await light.click();
	await expect(light).toHaveAttribute('aria-pressed', 'true');
	const indicator = theme.locator('[data-slot=theme-switch-indicator]');
	await expect(async () => {
		const chosen = await boxOf(light);
		const thumb = await boxOf(indicator);
		expect(thumb.x + thumb.width / 2).toBeCloseTo(chosen.x + chosen.width / 2, 1);
		expect(thumb.width).toBeCloseTo(chosen.width, 1);
	}).toPass();

	// The touch density keeps its 3 rem buttons: 96 px at a 32 px root font size.
	await useDensity(page, 'touch', 32);
	const touchBox = await boxOf(light);
	expect([touchBox.width, touchBox.height]).toEqual([96, 96]);
});

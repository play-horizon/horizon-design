/**
 * Browser tests of `ThemeSwitch`, on its docs page: at both sizes the track is as high as the
 * control scale says, the buttons sit 4 px inside it, the track, the thumb and the buttons are
 * fully round, and the thumb sits on the chosen button,
 * whatever the root font size and the direction; the track is sunken and the thumb a
 * surface, the look of every segmented track, and a button the keyboard reaches draws the kit's
 * control ring; a switch alone under the touch density (on itself) has 48 px buttons, each a
 * target of its own, with the ring around the button; and the track is as wide
 * and as high as its buttons in a flex row, a flex column or a grid that would stretch it, unless its
 * classes say otherwise. The page crossfades from the click on, the
 * pressed switch's thumb and icons as parts of their own; a second click meanwhile counts; and a
 * crossfade interrupted by another leaves no error.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	colourRgb,
	hasControlRing,
	isNear,
	layOutStretching,
	openDocsPage,
	styleOf,
	tokenRgb,
	undersizedTargets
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

test('the thumb stays on its button when a rem is not 16 px, and from right to left', async ({
	page
}) => {
	await openDocsPage(page, 'theme-switch');
	// The thumb then moves at once.
	await page.emulateMedia({ reducedMotion: 'reduce' });
	const track = cardTitled(page, 'Sizes').locator('[data-slot=theme-switch]').last();
	const thumb = track.locator('[data-slot=theme-switch-indicator]');
	for (const direction of ['ltr', 'rtl']) {
		await page.evaluate((dir) => {
			document.documentElement.dir = dir;
			document.documentElement.style.fontSize = '18px';
		}, direction);
		for (const name of ['System', 'Dark', 'Light']) {
			const button = track.getByRole('button', { name });
			await button.click();
			for (const side of ['x', 'y', 'width', 'height'] as const) {
				await expect
					.poll(async () => Math.abs((await boxOf(thumb))[side] - (await boxOf(button))[side]), {
						message: `${name}, ${direction}, ${side}`
					})
					.toBeLessThan(0.05);
			}
		}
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

test('the track is as wide and as high as its buttons, whatever stretches it', async ({ page }) => {
	await openDocsPage(page, 'theme-switch');
	const column = page.getByTestId('column');
	const [natural, stretched] = [0, 1].map((nth) =>
		column.locator('[data-slot=theme-switch]').nth(nth)
	);
	for (const layout of ['row', 'column', 'grid'] as const) {
		await layOutStretching(column, layout);
		// Three 22 px buttons, two 3 px gaps, and 3 px of padding and 1 px of border at each end.
		expect(await boxOf(natural), layout).toMatchObject({ width: 80, height: 30 });
	}
	expect((await boxOf(stretched)).width).toBe(320);
});

test('a crossfade interrupted by another leaves no error', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(`${error.name}: ${error.message}`));
	await openDocsPage(page, 'theme-switch');
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	// Pressed together, two switches start their crossfades together: the second interrupts the
	// first.
	await cardTitled(page, 'Sizes').evaluate((card) => {
		const [first, second] = card.querySelectorAll('[data-slot=theme-switch]');
		first.querySelector<HTMLElement>('[aria-label=System]')?.click();
		second.querySelector<HTMLElement>('[aria-label=Light]')?.click();
	});
	const root = page.locator('html');
	await expect(root).toHaveAttribute('data-theme', 'light');
	await expect(root).not.toHaveAttribute('data-crossfade');
	expect(errors).toEqual([]);
});

/**
 * Opens the docs page with its motion on, each crossfade held at its start, and gives the two
 * switches of its "Sizes" card.
 */
async function openHeld(page: Page): Promise<[Locator, Locator]> {
	await openDocsPage(page, 'theme-switch');
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.addStyleTag({
		content: '::view-transition-group(root) { animation-play-state: paused !important; }'
	});
	const switches = cardTitled(page, 'Sizes').locator('[data-slot=theme-switch]');
	return [switches.first(), switches.last()];
}

/** The names a pressed switch's thumb and icons have in the page's view transition. */
const parts = ['hd-theme-thumb', 'hd-theme-system', 'hd-theme-dark', 'hd-theme-light'];

/** The names of a switch's thumb and icons in the page's view transition. */
function partsOf(track: Locator): Promise<string[]> {
	return track.evaluate((element) =>
		[...element.children].map((child) => getComputedStyle(child).viewTransitionName)
	);
}

test('the page crossfades from the click on, and the thumb of the switch pressed slides', async ({
	page
}) => {
	const [pressed, other] = await openHeld(page);
	const none = ['none', 'none', 'none', 'none'];
	expect(await partsOf(pressed)).toEqual(none);
	// Read as the click ends: nothing waits before the crossfade.
	const onClick = await page.evaluateHandle(() => {
		const read = { crossfades: false };
		window.addEventListener('click', () => {
			read.crossfades = document.documentElement.dataset.crossfade === '';
		});
		return read;
	});
	await pressed.getByRole('button', { name: 'Light' }).click();
	expect(await onClick.jsonValue()).toEqual({ crossfades: true });
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	expect(await partsOf(pressed)).toEqual(parts);
	expect(await partsOf(other)).toEqual(none);
	// The browser slides it: its box changes from one mode to the other.
	const slides = () =>
		page.evaluate(() =>
			document
				.getAnimations()
				.map(({ effect }) => effect)
				.filter((effect) => effect instanceof KeyframeEffect)
				.filter(({ pseudoElement }) => pseudoElement === '::view-transition-group(hd-theme-thumb)')
				.map((effect) => new Set(effect.getKeyframes().map(({ transform }) => transform)).size)
		);
	await expect.poll(slides).toEqual([2]);
	await page.evaluate(() => {
		for (const animation of document.getAnimations()) animation.finish();
	});
	await expect.poll(() => partsOf(pressed)).toEqual(none);
});

test('a second click during the crossfade counts', async ({ page }) => {
	const [track] = await openHeld(page);
	const root = page.locator('html');
	const dark = track.getByRole('button', { name: 'Dark' });
	const { x, y, width, height } = await boxOf(dark);
	await track.getByRole('button', { name: 'Light' }).click();
	await expect(root).toHaveAttribute('data-theme', 'light');
	await expect(root).toHaveAttribute('data-crossfade');
	// The mouse alone: Playwright's click would wait for the button to take the pointer again.
	await page.mouse.click(x + width / 2, y + height / 2);
	await expect(root).toHaveAttribute('data-theme', 'dark');
	await expect(dark).toHaveAttribute('aria-pressed', 'true');
	// The end of the first crossfade leaves the second its parts.
	await expect(root).toHaveAttribute('data-crossfade');
	expect(await partsOf(track)).toEqual(parts);
	const thumb = await boxOf(track.locator('[data-slot=theme-switch-indicator]'));
	expect(thumb.x + thumb.width / 2).toBeCloseTo(x + width / 2, 1);
});

/**
 * Browser tests of the focus-ring tokens (`--focus-ring-width`, `--focus-ring-offset`) and the
 * focus lift (`--focus-lift-scale`), in both themes: with the tokens raised on the root, as an app
 * does on a TV, every kind of ring (`focusRing`'s control, field, stretched and row rings, the
 * rings the components draw themselves, and the browser's outline) takes the new width and offset;
 * a focused control or card takes the lift's scale once the app turns the lift on
 * (`data-focus-lift`), and no scale of its own otherwise. In a list or a menu that opens, the ring
 * is on the option the keys highlight, and never on the one the pointer does. The band outside a ring
 * (`--focus-ring-band`) is transparent unless it is set, and never fades in from the text's colour.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
	focusRingOf,
	openDocsPage,
	pointTo,
	setRingTokens,
	styleOf,
	useTouchDensity,
	type FocusRingKind,
	type RingTokens,
	type Theme
} from '../../test/browser.js';

/** The tokens an app might set on a TV: thicker and further out than the 2 px defaults. */
const raised: RingTokens = { width: 5, offset: 4 };

/**
 * Moves the keyboard's focus into `target` (onto it, or onto an element inside it, such as a
 * checkbox's hidden input) with the Tab key, from the page's heading, so the browser and Ark both
 * take it as the keyboard's (`:focus-visible`, `data-focus-visible`). Fails if Tab doesn't reach
 * it within the page's first 80 stops.
 */
async function focusFromKeyboard(target: Locator): Promise<void> {
	const page = target.page();
	await page.locator('main h1').click();
	for (let stop = 0; stop < 80; stop++) {
		await page.keyboard.press('Tab');
		if (await target.evaluate((element) => element.contains(document.activeElement))) return;
	}
	throw new Error(`Tab never reached ${target}`);
}

/** One ring: the page, how its focus is placed, the element drawing the ring, and its kind. */
interface RingCase {
	name: string;
	id: string;
	focus: (page: Page) => Promise<void>;
	ring: (page: Page) => Locator;
	pseudo?: '::after';
	kind: FocusRingKind;
}

const first = (page: Page, selector: string) => page.locator(`main ${selector}`).first();

/** The docs' first game card with a long name, and its stretched button. */
const gameCard = (page: Page) =>
	page.getByTestId('long-names').locator('[data-slot=game-card]').first();
const longName = (page: Page) =>
	gameCard(page).getByRole('button', { name: /^The extraordinarily long adventure/ });

/** The lists and menus that open: what opens the first of the page, and their options. */
const highlights = [
	{
		name: 'a select',
		id: 'select',
		opener: '[data-slot=select-trigger]',
		option: '[data-slot=select-item]'
	},
	{
		name: 'a combobox',
		id: 'combobox',
		opener: '[data-slot=combobox-input]',
		option: '[data-slot=combobox-item]'
	},
	{
		name: 'a menu',
		id: 'menu',
		opener: '[data-slot=menu-trigger]',
		option: '[data-slot=menu-item]'
	}
];

const cases: RingCase[] = [
	{
		name: 'a button (focusRing.control)',
		id: 'button',
		focus: (page) => focusFromKeyboard(first(page, '[data-slot=button]')),
		ring: (page) => first(page, '[data-slot=button]'),
		kind: 'control'
	},
	{
		name: "an input's frame (focusRing.field, drawn for its input)",
		id: 'input',
		focus: (page) => focusFromKeyboard(first(page, '[data-slot=input] input')),
		ring: (page) => first(page, '[data-slot=input]'),
		kind: 'field'
	},
	{
		name: 'a text area (focusRing.field)',
		id: 'textarea',
		focus: (page) => focusFromKeyboard(first(page, 'textarea')),
		ring: (page) => first(page, 'textarea'),
		kind: 'field'
	},
	{
		name: "a game card's stretched button (focusRing.stretched)",
		id: 'game-card',
		focus: (page) => focusFromKeyboard(longName(page)),
		ring: longName,
		pseudo: '::after',
		kind: 'control'
	},
	{
		name: 'a sidebar entry (focusRing.row)',
		id: 'sidebar',
		focus: (page) => focusFromKeyboard(first(page, '[data-slot=sidebar-item]')),
		ring: (page) => first(page, '[data-slot=sidebar-item]'),
		kind: 'row'
	},
	...(['checkbox', 'switch'] as const).map((id) => ({
		name: `a ${id}'s own ring`,
		id,
		focus: (page: Page) => focusFromKeyboard(first(page, `[data-scope=${id}][data-part=root]`)),
		ring: (page: Page) => first(page, `[data-scope=${id}][data-part=control][data-focus-visible]`),
		kind: 'control' as const
	})),
	{
		name: "a radio's own ring",
		id: 'radio-group',
		focus: (page) => focusFromKeyboard(first(page, '[data-scope=radio-group][data-part=root]')),
		ring: (page) => first(page, '[data-part=item-control][data-focus-visible]'),
		kind: 'control'
	},
	{
		name: "a segment's own ring",
		id: 'segment-group',
		focus: (page) => focusFromKeyboard(first(page, '[data-scope=segment-group][data-part=root]')),
		ring: (page) => first(page, '[data-scope=segment-group][data-part=item][data-focus-visible]'),
		kind: 'control'
	},
	{
		name: "a rating's star",
		id: 'rating-group',
		focus: async (page) => {
			await focusFromKeyboard(first(page, '[data-scope=rating-group][data-part=control]'));
			// Ark moves the focus to the next star as the value changes: wait until it has.
			const before = await page.evaluate(() => document.activeElement?.id);
			await page.keyboard.press('ArrowRight');
			await page.waitForFunction((id) => document.activeElement?.id !== id, before);
		},
		ring: (page) => page.locator('[data-scope=rating-group][data-part=item]:focus'),
		kind: 'control'
	},
	{
		name: "a link box, for its overlay's link",
		id: 'link-overlay',
		focus: (page) => focusFromKeyboard(first(page, '[data-slot=link-overlay]')),
		ring: (page) => first(page, '[data-slot=link-box]:has(:focus-visible)'),
		kind: 'control'
	},
	{
		name: "a listbox's highlighted option",
		id: 'listbox',
		focus: async (page) => {
			await focusFromKeyboard(first(page, '[data-scope=listbox][data-part=content]'));
			await page.keyboard.press('ArrowDown');
		},
		ring: (page) => first(page, '[data-slot=listbox-item][data-highlighted]'),
		kind: 'row'
	},
	...highlights.map(({ name, id, opener, option }) => ({
		name: `the option a key highlights in ${name}`,
		id,
		focus: async (page: Page) => {
			await focusFromKeyboard(first(page, opener));
			await page.keyboard.press(id === 'combobox' ? 'ArrowDown' : 'Enter');
			await expect(page.locator(option).first()).toBeVisible();
			await page.keyboard.press('ArrowDown');
		},
		ring: (page: Page) => page.locator(`${option}[data-highlighted]`),
		kind: 'row' as const
	}))
];

test("the band's colour is set at rest, so an animated control never fades it in", async ({
	page
}) => {
	await openDocsPage(page, 'nav-link');
	const link = first(page, '[data-slot=nav-link]');
	expect(await styleOf(link, 'transition-property')).toContain('outline-color');
	// The computed value of `transparent`.
	expect(await styleOf(link, 'outline-color')).toBe('rgba(0, 0, 0, 0)');
	await page.addStyleTag({
		content: '* { transition: none !important; } :root { --focus-ring-band: rgb(1 2 3); }'
	});
	expect(await styleOf(link, 'outline-color')).toBe('rgb(1, 2, 3)');
});

for (const theme of ['dark', 'light'] as Theme[]) {
	test(`at touch density the ring follows the whole radio option (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'radio-group', theme);
		await useTouchDensity(page);
		await setRingTokens(page, raised);
		const group = first(page, '[data-slot=radio-group]');
		await focusFromKeyboard(group);
		const options = group.locator('[data-slot=radio-group-item]');
		await page.keyboard.press('ArrowDown');
		await expect(options.nth(1).getByRole('radio')).toBeFocused();
		expect(await focusRingOf(options.nth(1), null, raised)).toBe('control');
		expect(
			await focusRingOf(options.nth(1).locator('[data-part=item-control]'), null, raised)
		).toBeNull();
		expect(await focusRingOf(options.first(), null, raised)).toBeNull();
	});

	test(`at touch density the slider ring surrounds a larger thumb (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'slider', theme);
		const thumb = first(page, '[data-scope=slider][data-part=thumb]');
		expect(await styleOf(thumb, 'width')).toBe('16px');
		await useTouchDensity(page);
		await setRingTokens(page, raised);
		await focusFromKeyboard(thumb);
		await page.keyboard.press('ArrowRight');
		expect(await styleOf(thumb, 'width')).toBe('24px');
		expect(await styleOf(thumb, 'height')).toBe('24px');
		expect(await focusRingOf(thumb, null, raised)).toBe('control');
	});

	for (const { name, id, focus, ring, pseudo, kind } of cases) {
		test(`${name} follows the ring tokens (${theme})`, async ({ page }) => {
			await openDocsPage(page, id, theme);
			await focus(page);
			expect(await focusRingOf(ring(page), pseudo ?? null)).toBe(kind);
			await setRingTokens(page, raised);
			expect(await focusRingOf(ring(page), pseudo ?? null, raised)).toBe(kind);
		});
	}

	for (const { name, id, opener, option } of highlights) {
		test(`the ring goes as the pointer moves over ${name} (${theme})`, async ({ page }) => {
			await openDocsPage(page, id, theme);
			await first(page, opener).focus();
			await page.keyboard.press(id === 'combobox' ? 'ArrowDown' : 'Enter');
			await expect(page.locator(option).first()).toBeVisible();
			await page.keyboard.press('ArrowDown');
			const highlighted = page.locator(`${option}[data-highlighted]`);
			await expect.poll(() => focusRingOf(highlighted)).toBe('row');

			const hovered = page.locator(`${option}:not([data-disabled])`).nth(2);
			await pointTo(hovered);
			await expect(hovered).toHaveAttribute('data-highlighted');
			await expect(highlighted).toHaveCount(1);
			expect(await focusRingOf(hovered)).toBeNull();

			// The next key takes over from there.
			await page.keyboard.press('ArrowUp');
			await expect(hovered).not.toHaveAttribute('data-highlighted');
			expect(await focusRingOf(highlighted)).toBe('row');
		});
	}

	test(`the browser's outline follows the ring tokens (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'button', theme);
		await page.evaluate(() => {
			const plain = document.createElement('div');
			plain.tabIndex = 0;
			plain.dataset.probe = '';
			document.querySelector('main')?.append(plain);
		});
		const plain = page.locator('[data-probe]');
		await page.keyboard.press('Shift');
		await plain.focus();
		expect(await plain.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
		expect([await styleOf(plain, 'outline-width'), await styleOf(plain, 'outline-offset')]).toEqual(
			['2px', '2px']
		);
		await setRingTokens(page, raised);
		expect([await styleOf(plain, 'outline-width'), await styleOf(plain, 'outline-offset')]).toEqual(
			['5px', '4px']
		);
	});

	test(`a focused control and card lift only once the lift is on (${theme})`, async ({ page }) => {
		const turnOn = (scale: string | null) =>
			page.evaluate((value) => {
				document.documentElement.dataset.focusLift = '';
				if (value) document.documentElement.style.setProperty('--focus-lift-scale', value);
			}, scale);
		await openDocsPage(page, 'game-card', theme);
		const card = gameCard(page);
		await focusFromKeyboard(longName(page));
		expect(await styleOf(card, 'scale')).toBe('none');
		await turnOn(null);
		expect(await styleOf(card, 'scale')).toBe('1.05');

		await openDocsPage(page, 'button', theme);
		const button = first(page, '[data-slot=button]');
		await focusFromKeyboard(button);
		expect(await styleOf(button, 'scale')).toBe('none');
		await turnOn('1.1');
		expect(await styleOf(button, 'scale')).toBe('1.1');
	});

	test(`without the lift, a focused swatch keeps its zoom under the pointer (${theme})`, async ({
		page
	}) => {
		await openDocsPage(page, 'color-picker', theme);
		await page.locator('main [data-scope=color-picker][data-part=trigger]').first().click();
		const swatch = page.locator('[data-slot=color-picker-swatch]').first();
		await expect(swatch).toBeVisible();
		await page.keyboard.press('Shift');
		await swatch.focus();
		expect(await swatch.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
		await swatch.hover();
		await expect.poll(() => styleOf(swatch, 'scale')).toBe('1.1');
	});
}

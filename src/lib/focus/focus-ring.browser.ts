/**
 * Browser tests of the focus-ring tokens (`--focus-ring-width`, `--focus-ring-offset`) and the
 * focus lift (`--focus-lift-scale`), in both themes: with the tokens raised on the root, as an app
 * does on a TV, every kind of ring (`focusRing`'s control, field, stretched and row rings, the
 * rings the components draw themselves, and the browser's outline) takes the new width and offset,
 * and under the tv density each takes that density's own, a 4 px ring 3 px out;
 * a focused control or card takes the lift's scale once the app turns the lift on
 * (`data-focus-lift`), and no scale of its own otherwise.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
	focusRingOf,
	openDocsPage,
	setRingTokens,
	styleOf,
	useDensity,
	type FocusRingKind,
	type RingTokens,
	type Theme
} from '../../test/browser.js';

/** The tokens an app might set on a TV: thicker and further out than the 2 px defaults. */
const raised: RingTokens = { width: 5, offset: 4 };

/** The tokens of the tv density (`focus.css`): a 4 px ring, 3 px out. */
const tv: RingTokens = { width: 4, offset: 3 };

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

/** The stretched button of the docs' `feature` game card with a long name. */
const featureCard = (page: Page) =>
	page.getByTestId('long-names').locator('[data-variant=feature]');
const longName = (page: Page) =>
	featureCard(page).getByRole('button', { name: /^The extraordinarily long adventure/ });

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
	}
];

for (const theme of ['dark', 'light'] as Theme[]) {
	for (const { name, id, focus, ring, pseudo, kind } of cases) {
		test(`${name} follows the ring tokens (${theme})`, async ({ page }) => {
			await openDocsPage(page, id, theme);
			await focus(page);
			expect(await focusRingOf(ring(page), pseudo ?? null)).toBe(kind);
			await setRingTokens(page, raised);
			expect(await focusRingOf(ring(page), pseudo ?? null, raised)).toBe(kind);
		});

		test(`${name} draws the tv density's thicker ring (${theme})`, async ({ page }) => {
			await openDocsPage(page, id, theme);
			await useDensity(page, 'tv');
			await focus(page);
			expect(await focusRingOf(ring(page), pseudo ?? null, tv)).toBe(kind);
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

	test(`the browser's outline is the tv density's 4 px, 3 px out (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'button', theme);
		await useDensity(page, 'tv');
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
			['4px', '3px']
		);
	});

	test(`a focused control and card lift only once the lift is on (${theme})`, async ({ page }) => {
		const turnOn = (scale: string | null) =>
			page.evaluate((value) => {
				document.documentElement.dataset.focusLift = '';
				if (value) document.documentElement.style.setProperty('--focus-lift-scale', value);
			}, scale);
		await openDocsPage(page, 'game-card', theme);
		const card = featureCard(page);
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

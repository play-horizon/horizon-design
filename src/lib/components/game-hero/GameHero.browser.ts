/**
 * Browser tests of `GameHero`, on its docs page: at a phone's width (390 px) a long name wraps on two
 * lines of the smaller heading size and the aside goes under the text; in a wide hero it sits beside
 * it; a name that is a link draws its focus ring whole, and visible over any picture; every text keeps
 * its contrast over the picture that is worst for the theme; and the veil that gives it fades with no
 * line the eye finds.
 * @module
 */
import { expect, test, type Locator } from '@playwright/test';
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

/** The name of the hero over the worst picture: two lines of it. */
const longName = 'The extraordinarily long adventure of the lighthouse keeper';

/** A name of one line. */
const shortName = 'Skyline Parkour';

/** Waits until the hero has the picture that is worst for the theme. */
const expectWorstPicture = (hero: Locator, theme: 'dark' | 'light') =>
	expect(hero.locator('img').first()).toHaveAttribute(
		'src',
		theme === 'dark' ? /fill='white'/ : /fill='black'/
	);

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
	const link = page.getByTestId('worst-picture').getByRole('link', { name: longName });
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

/**
 * Checks the contrast of the hero's texts at each width (in px), with each name and length of the
 * description, on the top corners of each text: there the veil is lightest behind it, and a pixel is
 * clear of the letters. `least` (4.5:1 by default) is for every text but the name.
 */
async function expectContrast(
	hero: Locator,
	theme: 'dark' | 'light',
	texts: { selector: string; token: string }[],
	cases: { width: number; title: string; sentences: number; least?: number }[]
): Promise<void> {
	const page = hero.page();
	await expectWorstPicture(hero, theme);
	const fromLevels = (levels: number[]) =>
		new Color('srgb', levels.map((level) => level / 255) as [number, number, number]);
	// WCAG asks 3:1 of large text, which the name is, and 4.5:1 of the rest. Over a white picture in the
	// dark theme the veil gives the name a little less, so that it covers less of every other picture
	// (its shadow, not measured here, adds to it).
	const leastOfName = theme === 'dark' ? 2.6 : 3;
	const measured: { selector: string; token: string; floor?: number }[] = [
		{ selector: 'h2', token: '--fg', floor: leastOfName },
		...texts
	];
	for (const { width, title, sentences, least = 4.5 } of cases) {
		// Over the whole window: the largest name.
		await hero.evaluate(
			(element, value) => {
				Object.assign(element.style, { position: 'fixed', inset: '0', zIndex: '100' });
				element.style.width = `${value.width}px`;
				const name = element.querySelector('h2 span');
				const description = element.querySelector('[data-slot=game-hero-text] p');
				if (!name || !description) throw new Error('the hero has no name or no description');
				name.textContent = value.title;
				description.textContent = 'Run across the roofs of a city. '.repeat(value.sentences);
			},
			{ width, title, sentences }
		);
		for (const { selector, token, floor = least } of measured) {
			const colour = fromLevels(await tokenRgb(page, token));
			const box = await boxOf(hero.locator(selector).first());
			for (const x of [box.x + 1, box.x + box.width - 1]) {
				const painted = fromLevels(await pixelAt(page, x, box.y + 1));
				expect(
					colour.contrast(painted, 'WCAG21'),
					`${selector} at ${x}, ${width} px wide, ${title}, ${sentences} sentences`
				).toBeGreaterThanOrEqual(floor);
			}
		}
	}
}

// The picture is white in the dark theme and black in the light one.
for (const theme of ['dark', 'light'] as const) {
	test(`every text keeps its contrast over the worst picture (${theme})`, async ({ page }) => {
		await page.setViewportSize({ width: 1600, height: 1600 });
		await openDocsPage(page, 'game-hero', theme);
		const description = { selector: '[data-slot=game-hero-text] p', token: '--fg-2' };
		// A one-line name leaves the other texts nearer the top of the veil, a long description even more:
		// from 72 rem on, where the veil isn't lifted, so that the picture shows, the first lines of a long
		// text go a little under 4.5:1.
		const leastOfLongText = theme === 'dark' ? 3.6 : 4.2;
		await expectContrast(
			page.getByTestId('worst-picture'),
			theme,
			[
				{ selector: '[data-slot=game-hero-byline]', token: '--fg' },
				description,
				{ selector: '[data-slot=game-hero-aside] h2', token: '--fg' }
			],
			[
				{ width: 1600, title: longName, sentences: 1 },
				{ width: 1600, title: shortName, sentences: 1 },
				{ width: 1600, title: shortName, sentences: 60, least: leastOfLongText },
				...[1000, 800, 320].flatMap((width) =>
					[1, 60].map((sentences) => ({ width, title: shortName, sentences }))
				)
			]
		);
		await page.reload();
		await expectContrast(
			page.getByTestId('worst-picture-no-byline'),
			theme,
			[description],
			[1600, 1000, 800, 320].flatMap((width) =>
				[1, 60].map((sentences) => ({ width, title: shortName, sentences }))
			)
		);
	});

	test(`focus rings show over the worst picture (${theme})`, async ({ page }) => {
		await page.setViewportSize({ width: 1600, height: 900 });
		await openDocsPage(page, 'game-hero', theme);
		const hero = page.getByTestId('worst-picture');
		await expectWorstPicture(hero, theme);
		const link = hero.getByRole('link', { name: longName });
		await link.focus();
		await page.keyboard.press('Shift+Tab');
		await page.keyboard.press('Tab');
		await expect(link).toBeFocused();
		const box = await boxOf(link);
		// The ring is 2 px wide, 2 px out: a band of the page's colour lies inside it, and one outside.
		const [band, ringColour] = [
			await tokenRgb(page, '--background'),
			await tokenRgb(page, '--primary-strong')
		];
		for (const [distance, expected] of [
			[1, band],
			[3, ringColour],
			[5, band]
		] as const) {
			const painted = await pixelAt(page, box.x + box.width / 2, box.y - distance);
			expect(isNear(painted, expected), `${distance} px above the link: ${painted}`).toBe(true);
		}

		// A plain link keeps the browser's outline, 2 px wide and 2 px out, as its ring.
		const byline = hero.locator('[data-slot=game-hero-text] > :nth-child(2) > :nth-child(1)');
		await byline.evaluate((element) => {
			element.innerHTML = '<a href="#creator">Lena Novak</a>';
		});
		await page.keyboard.press('Tab');
		const plain = byline.getByRole('link');
		await expect(plain).toBeFocused();
		const plainBox = await boxOf(plain);
		const painted = await pixelAt(page, plainBox.x + plainBox.width / 2, plainBox.y - 3);
		expect(isNear(painted, ringColour), `3 px above the plain link: ${painted}`).toBe(true);
	});

	for (const direction of [
		{ page: 'ltr', hero: 'ltr', width: 1600, sentences: 1 },
		{ page: 'ltr', hero: 'ltr', width: 1600, sentences: 60 },
		{ page: 'ltr', hero: 'ltr', width: 1000, sentences: 60 },
		{ page: 'ltr', hero: 'ltr', width: 390, sentences: 1 },
		{ page: 'ltr', hero: 'rtl', width: 1600, sentences: 1 },
		{ page: 'rtl', hero: 'ltr', width: 1600, sentences: 1 }
	]) {
		const directions = `${direction.hero} in ${direction.page}, ${direction.width} px, ${direction.sentences} sentences`;
		test(`the veil has no edge over a plain picture (${theme}, ${directions})`, async ({
			page
		}) => {
			await page.setViewportSize({ width: 1600, height: 1600 });
			await openDocsPage(page, 'game-hero', theme);
			const hero = page.getByTestId('worst-picture');
			await expectWorstPicture(hero, theme);
			await hero.evaluate((element, value) => {
				document.documentElement.setAttribute('dir', value.page);
				element.setAttribute('dir', value.hero);
				element.style.maxWidth = `${value.width}px`;
				const description = element.querySelector('[data-slot=game-hero-text] p');
				if (!description) throw new Error('the hero has no description');
				description.textContent = 'Run across the roofs of a city. '.repeat(value.sentences);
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
				// The change over 8 px: more than a level per pixel reads as a bar across the picture.
				const falls = levels.slice(8).map((level, index) => Math.abs(level - (levels[index] ?? 0)));
				expect(Math.max(...falls), `${name}, steepest`).toBeLessThanOrEqual(8);
				// How much the slope changes from 8 px to the next 8: a fall that starts at once at that
				// rate changes it by 8 levels there, a slow start by one or two.
				const turns = levels
					.slice(16)
					.map((level, index) =>
						Math.abs(level - 2 * (levels[index + 8] ?? 0) + (levels[index] ?? 0))
					);
				expect(Math.max(...turns), `${name}, sharpest bend`).toBeLessThanOrEqual(5);
			}
		});
	}
}

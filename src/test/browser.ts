/**
 * Helpers of the browser tests (`*.browser.ts`, run by Playwright against the built docs site):
 * opening a component's docs page in a given theme, with motion reduced so every transition ends at
 * once, resizing the window and scrolling the page so that no later step meets a resize or a scroll
 * still on its way, reading an element's box, style and text contrast, reading the colour really
 * painted at a point (to check a focus ring is drawn, not clipped), and telling which focus ring
 * an element draws at given ring tokens.
 * @module
 */
import type { Locator, Page } from '@playwright/test';

/** A theme the docs site can be opened in. */
export type Theme = 'dark' | 'light';

/**
 * Opens the docs page of the component `id` (its route, such as `button`) in `theme`, and
 * resolves once the page is hydrated, so it reacts to input, and its fonts have loaded, so its
 * layout no longer moves. Motion is reduced: transitions and animations end at once, so a box is
 * measured where it rests.
 */
export async function openDocsPage(page: Page, id: string, theme: Theme = 'dark'): Promise<void> {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.addInitScript((mode) => localStorage.setItem('horizon-theme', mode), theme);
	await page.goto(`/${id}`);
	await page.locator('html[data-hydrated]').waitFor({ state: 'attached' });
	// The fonts swap in when they arrive: a later swap would move the layout under a test, and a
	// scrolled area keeps its anchor by scrolling, which closes a tooltip opened by the pointer.
	await page.evaluate(() => document.fonts.ready);
}

/**
 * Resizes the window to `size` and resolves once the page has been laid out at that size, and the
 * frame after it has dispatched the scroll events the resize caused: Playwright's resize resolves
 * before the page is laid out again.
 */
export async function resizeWindow(
	page: Page,
	size: { width: number; height: number }
): Promise<void> {
	await page.setViewportSize(size);
	await page.waitForFunction(
		({ width, height }) => innerWidth === width && innerHeight === height,
		size
	);
	await page.evaluate(
		() =>
			new Promise((resolve) => {
				// Reading a box lays the page out at the new size now, so the frame waited for
				// dispatches the scroll events that layout caused.
				void document.documentElement.offsetHeight;
				requestAnimationFrame(resolve);
			})
	);
}

/**
 * Scrolls the element into view, placed as `block` says, and resolves once the frame after it has
 * dispatched the scroll events it caused (a scroll closes a tooltip opening under the pointer).
 */
export async function scrollIntoView(
	locator: Locator,
	block: ScrollLogicalPosition = 'center'
): Promise<void> {
	await locator.evaluate(async (element, position) => {
		element.scrollIntoView({ block: position });
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}, block);
}

/**
 * Scrolls the docs page's main area by `top` pixels, and resolves once its scroll event has been
 * handled (Ark closes a tooltip on that event). Fails at once, rather than waiting for an event
 * that never comes, when the area can't scroll by exactly `top`.
 */
export async function scrollPageBy(page: Page, top: number): Promise<void> {
	const moved = await page.locator('main').evaluate(
		(main, by) =>
			new Promise<number>((resolve) => {
				const from = main.scrollTop;
				main.scrollBy({ top: by });
				const distance = main.scrollTop - from;
				if (distance === 0) resolve(0);
				else main.addEventListener('scroll', () => resolve(distance), { once: true });
			}),
		top
	);
	if (moved !== top) throw new Error(`The page scrolled by ${moved} px, not ${top} px`);
}

/**
 * Scrolls the docs page's main area by 10 pixels, down or, at its end, up, as `scrollPageBy` does.
 */
export async function scrollPageALittle(page: Page): Promise<void> {
	const room = await page
		.locator('main')
		.evaluate((main) => main.scrollHeight - main.clientHeight - main.scrollTop);
	await scrollPageBy(page, room >= 10 ? 10 : -10);
}

/** The element's border box, in CSS pixels; fails if the element isn't rendered. */
export async function boxOf(locator: Locator): Promise<{
	x: number;
	y: number;
	width: number;
	height: number;
}> {
	const box = await locator.boundingBox();
	if (!box) throw new Error(`${locator} has no box: it isn't rendered`);
	return box;
}

/**
 * The element's box once it rests: its animations finished and its box unchanged across two
 * animation frames. A popover is placed by Ark after it shows (Floating UI measures, then moves it
 * from its unplaced spot, a viewport's height above), and it zooms in.
 */
export async function restingBoxOf(locator: Locator): Promise<{
	x: number;
	y: number;
	width: number;
	height: number;
}> {
	await locator.evaluate(async (element) => {
		const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
		const boxText = () => JSON.stringify(element.getBoundingClientRect());
		for (;;) {
			// Finite animations only (a spinner inside would never end); a cancelled one rejects.
			const finite = element
				.getAnimations({ subtree: true })
				.filter((animation) => animation.effect?.getTiming().iterations !== Infinity);
			await Promise.all(finite.map((animation) => animation.finished.catch(() => {})));
			const before = boxText();
			await frame();
			await frame();
			if (boxText() === before) return;
		}
	});
	return boxOf(locator);
}

/**
 * The element's computed style property, such as `border-top-left-radius`, once the element's
 * CSS transitions have ended: a style read right after a state change could otherwise catch a
 * value mid-way (reduced motion still takes a frame). Animations, which may run forever, are not
 * waited for.
 */
export function styleOf(locator: Locator, property: string): Promise<string> {
	return locator.evaluate(async (element, name) => {
		const transitions = element
			.getAnimations()
			.filter((animation) => animation instanceof CSSTransition);
		// A transition cancelled meanwhile rejects: the style is then already its end value.
		await Promise.all(transitions.map((transition) => transition.finished.catch(() => {})));
		return getComputedStyle(element).getPropertyValue(name);
	}, property);
}

/** The docs page's example card whose title is exactly `title`. */
export function cardTitled(page: Page, title: string): Locator {
	return page.locator('[data-slot=card]', {
		has: page.locator('[data-slot=card-title]').getByText(title, { exact: true })
	});
}

/**
 * The WCAG 2 contrast of the element's text colour (an icon drawn in `currentColor` included)
 * on what lies behind it: the backgrounds of the element and its ancestors, laid over each other
 * from the nearest opaque one, as the page paints them. Colours are converted to sRGB by a canvas.
 */
export function contrastOf(locator: Locator): Promise<number> {
	return locator.evaluate((element) => {
		const canvas = document.createElement('canvas');
		canvas.width = 1;
		canvas.height = 1;
		const context = canvas.getContext('2d', { willReadFrequently: true });
		if (!context) throw new Error('no 2D canvas');
		const backgrounds: string[] = [];
		for (let node: Element | null = element; node; node = node.parentElement) {
			const background = getComputedStyle(node).backgroundColor;
			backgrounds.unshift(background);
			context.clearRect(0, 0, 1, 1);
			context.fillStyle = background;
			context.fillRect(0, 0, 1, 1);
			if (context.getImageData(0, 0, 1, 1).data[3] === 255) break;
		}
		const paint = (colours: string[]) => {
			context.clearRect(0, 0, 1, 1);
			for (const colour of colours) {
				context.fillStyle = colour;
				context.fillRect(0, 0, 1, 1);
			}
			return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
		};
		const luminance = (rgb: number[]) => {
			const [r, g, b] = rgb.map((channel) => {
				const value = channel / 255;
				return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
			});
			return 0.2126 * r + 0.7152 * g + 0.0722 * b;
		};
		const behind = luminance(paint(backgrounds));
		const text = luminance(paint([...backgrounds, getComputedStyle(element).color]));
		return (Math.max(behind, text) + 0.05) / (Math.min(behind, text) + 0.05);
	});
}

/** An sRGB colour as its red, green and blue channels, 0 to 255. */
export type Rgb = [number, number, number];

/**
 * The colour the page paints at the CSS pixel (`x`, `y`) of the viewport (scroll what is measured
 * into view first), read from a screenshot: what is really drawn, so a ring clipped by an
 * ancestor reads as the colour under it.
 */
export async function pixelAt(page: Page, x: number, y: number): Promise<Rgb> {
	const png = await page.screenshot({
		clip: { x: Math.floor(x), y: Math.floor(y), width: 1, height: 1 }
	});
	return page.evaluate(async (source) => {
		const image = new Image();
		image.src = `data:image/png;base64,${source}`;
		await image.decode();
		const canvas = new OffscreenCanvas(1, 1);
		const context = canvas.getContext('2d');
		if (!context) throw new Error('no 2D canvas');
		context.drawImage(image, 0, 0);
		const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
		return [red, green, blue] as Rgb;
	}, png.toString('base64'));
}

/** The sRGB value of the theme token `--name` (such as `--primary`), as the page paints it. */
export function tokenRgb(page: Page, name: string): Promise<Rgb> {
	return page.evaluate((token) => {
		const canvas = new OffscreenCanvas(1, 1);
		const context = canvas.getContext('2d');
		if (!context) throw new Error('no 2D canvas');
		context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(token);
		context.fillRect(0, 0, 1, 1);
		const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
		return [red, green, blue] as Rgb;
	}, name);
}

/**
 * Whether the element draws the kit's control focus ring (`focusRing.control`) at the default
 * ring tokens: a 2 px ring 2 px outside its box, two box shadows spreading 2 px and 4 px.
 */
export function hasControlRing(locator: Locator): Promise<boolean> {
	return locator.evaluate((element) => {
		const shadow = getComputedStyle(element).boxShadow;
		return shadow.includes('0px 0px 0px 2px') && shadow.includes('0px 0px 0px 4px');
	});
}

/**
 * The sRGB value of a CSS colour (a computed style, such as `oklch(…)`), painted over white: a
 * translucent colour comes out as the page would show it over white.
 */
export function colourRgb(page: Page, colour: string): Promise<Rgb> {
	return page.evaluate((value) => {
		const canvas = new OffscreenCanvas(1, 1);
		const context = canvas.getContext('2d');
		if (!context) throw new Error('no 2D canvas');
		context.fillStyle = 'white';
		context.fillRect(0, 0, 1, 1);
		context.fillStyle = value;
		context.fillRect(0, 0, 1, 1);
		const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
		return [red, green, blue] as Rgb;
	}, colour);
}

/** Whether two colours differ by at most `tolerance` on every channel (antialiasing, rounding). */
export function isNear(colour: Rgb, expected: Rgb, tolerance = 6): boolean {
	return colour.every((channel, index) => Math.abs(channel - expected[index]) <= tolerance);
}

/** One of the library's focus rings (`focusRing` in `src/lib/focus/focus-ring.ts`). */
export type FocusRingKind = 'control' | 'field' | 'row';

/** The focus-ring tokens a ring is measured at, in CSS pixels: the defaults are 2 and 2. */
export interface RingTokens {
	/** `--focus-ring-width`. */
	width: number;
	/** `--focus-ring-offset`. */
	offset: number;
}

/**
 * Which of the library's focus rings the element draws once its transitions end (or its
 * `::after`, for a ring drawn around a stretched link), read from its computed `box-shadow`, for
 * the ring tokens `tokens` (2 px and 2 px by default): `control`, a band of the page background
 * `offset` wide then a `--primary` ring `width` wide outside the box; `field`, a ring of
 * `--primary` at 20%, one and a half times `width`, outside; `row`, a `--primary` ring `width`
 * wide inside. `null` when it draws none of them. Each expected ring is serialised by the page
 * itself, from a probe, as it serialises the element's shadow.
 */
export function focusRingOf(
	locator: Locator,
	pseudo: '::after' | null = null,
	tokens: RingTokens = { width: 2, offset: 2 }
): Promise<FocusRingKind | null> {
	return locator.evaluate(
		async (element, { pseudoElement, width, offset }) => {
			// The ring is read once the transitions of the element and its pseudo-elements have
			// ended (a cancelled one rejects: its value is then the end one).
			const transitions = element
				.getAnimations({ subtree: true })
				.filter((animation) => animation instanceof CSSTransition);
			await Promise.all(transitions.map((transition) => transition.finished.catch(() => {})));
			// A new probe for each ring, without transitions: a probe whose shadow changed would
			// read as the start of a transition from its previous one.
			const serialised = (shadow: string) => {
				const probe = document.createElement('div');
				probe.style.transition = 'none';
				probe.style.boxShadow = shadow;
				document.body.append(probe);
				const value = getComputedStyle(probe).boxShadow;
				probe.remove();
				return value;
			};
			const rings = {
				control: serialised(
					`0 0 0 ${offset}px var(--background), 0 0 0 ${offset + width}px var(--primary)`
				),
				field: serialised(
					`0 0 0 ${width * 1.5}px color-mix(in oklab, var(--primary) 20%, transparent)`
				),
				row: serialised(`inset 0 0 0 ${width}px var(--primary)`)
			};
			const shadow = getComputedStyle(element, pseudoElement).boxShadow;
			const kinds = ['control', 'field', 'row'] as const;
			return kinds.find((kind) => shadow.includes(rings[kind])) ?? null;
		},
		{ pseudoElement: pseudo, ...tokens }
	);
}

/**
 * Sets the focus-ring tokens on the page's root, as an app does at a TV breakpoint, and resolves
 * once the page's style has them.
 */
export async function setRingTokens(page: Page, tokens: RingTokens): Promise<void> {
	await page.evaluate(({ width, offset }) => {
		const root = document.documentElement;
		root.style.setProperty('--focus-ring-width', `${width}px`);
		root.style.setProperty('--focus-ring-offset', `${offset}px`);
		void getComputedStyle(root).getPropertyValue('--focus-ring-width');
	}, tokens);
}

/**
 * Moves the pointer onto the element's centre in a few steps, as a hand does, so Ark's tooltip
 * sees it enter and move: a one-step `hover()` can be missed while the machine is busy.
 */
export async function pointTo(locator: Locator): Promise<void> {
	await locator.scrollIntoViewIfNeeded();
	const box = await boxOf(locator);
	await locator.page().mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
}

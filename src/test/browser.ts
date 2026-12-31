/**
 * Helpers of the browser tests (`*.browser.ts`, run by Playwright against the built docs site):
 * opening a component's docs page in a given theme, with motion reduced so every transition ends at
 * once, resizing the window and scrolling the page so that no later step meets a resize or a scroll
 * still on its way, laying elements out in a parent that stretches them,
 * reading an element's box, style and text contrast and the space around its content, reading the colour really
 * painted at a point (to check a focus ring is drawn, not clipped), telling which focus ring an
 * element draws at given ring tokens, dragging a number field's scrubber, and putting a page under the touch density to measure its
 * targets.
 * @module
 */
import { expect, type Locator, type Page } from '@playwright/test';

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
 * The space, in CSS pixels, between each side of `outer`'s border box and what it holds, from
 * `first` (at its left and top) to `last` (at its right and bottom; `first` itself by default).
 */
export async function insetsOf(
	outer: Locator,
	first: Locator,
	last: Locator = first
): Promise<{ left: number; top: number; right: number; bottom: number }> {
	const [box, start, end] = await Promise.all([boxOf(outer), boxOf(first), boxOf(last)]);
	return {
		left: start.x - box.x,
		top: start.y - box.y,
		right: box.x + box.width - (end.x + end.width),
		bottom: box.y + box.height - (end.y + end.height)
	};
}

/**
 * Lays the element's children out in a flex row or column, or in a grid of one column, 320 px wide
 * and 400 px high, each of them stretched by the layout: what tells a child that keeps its content's
 * size from one that takes its parent's.
 */
export function layOutStretching(
	parent: Locator,
	layout: 'row' | 'column' | 'grid'
): Promise<void> {
	return parent.evaluate((element: HTMLElement, layout) => {
		Object.assign(element.style, {
			display: layout === 'grid' ? 'grid' : 'flex',
			flexFlow: `${layout === 'grid' ? 'row' : layout} nowrap`,
			alignItems: 'stretch',
			// The parent's own classes, or a flex column it sits in, would set its size otherwise.
			flex: 'none',
			maxWidth: 'none',
			width: '320px',
			height: '400px'
		});
	}, layout);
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
 * value mid-way (under reduced motion none starts). Animations, which may run forever, are not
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

/** A rectangle of the viewport, in whole CSS pixels. */
export interface Area {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/**
 * The colours the page paints in `area` of the viewport (scroll what is measured into view first),
 * row by row, read from a screenshot: what is really drawn, so a ring clipped by an ancestor reads
 * as the colour under it.
 */
export async function pixelsOf(page: Page, area: Area): Promise<Rgb[]> {
	const png = await page.screenshot({ clip: { ...area } });
	return page.evaluate(
		async ({ source, width, height }) => {
			const image = new Image();
			image.src = `data:image/png;base64,${source}`;
			await image.decode();
			const canvas = new OffscreenCanvas(width, height);
			const context = canvas.getContext('2d');
			if (!context) throw new Error('no 2D canvas');
			context.drawImage(image, 0, 0);
			const { data } = context.getImageData(0, 0, width, height);
			return Array.from({ length: width * height }, (_, index) =>
				Array.from(data.slice(index * 4, index * 4 + 3))
			) as Rgb[];
		},
		{ source: png.toString('base64'), width: area.width, height: area.height }
	);
}

/** The colour the page paints at the CSS pixel (`x`, `y`) of the viewport, as {@link pixelsOf} reads it. */
export async function pixelAt(page: Page, x: number, y: number): Promise<Rgb> {
	const [pixel] = await pixelsOf(page, { x: Math.floor(x), y: Math.floor(y), width: 1, height: 1 });
	if (!pixel) throw new Error(`no pixel at ${x}, ${y}`);
	return pixel;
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
 * `offset` wide then a `--primary-strong` ring `width` wide outside the box; `field`, a ring of
 * `--primary` at 20%, one and a half times `width`, outside; `row`, a `--primary-strong` ring
 * `width` wide inside. `null` when it draws none of them. Each expected ring is serialised by the
 * page itself, from a probe, as it serialises the element's shadow.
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
					`0 0 0 ${offset}px var(--background), 0 0 0 ${offset + width}px var(--primary-strong)`
				),
				field: serialised(
					`0 0 0 ${width * 1.5}px color-mix(in oklab, var(--primary) 20%, transparent)`
				),
				row: serialised(`inset 0 0 0 ${width}px var(--primary-strong)`)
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
 * Puts the open page under the touch density (`data-density="touch"` on `<html>`), as an app does
 * where the input in use is a finger or a remote, with the root font size at `rootFontSize`
 * pixels, as an app sets it to scale the kit (16 by default, the browser's), and resolves once the
 * page is laid out under them and its transitions have ended.
 */
export async function useTouchDensity(page: Page, rootFontSize = 16): Promise<void> {
	await page.evaluate(async (fontSize) => {
		document.documentElement.dataset.density = 'touch';
		document.documentElement.style.fontSize = `${fontSize}px`;
		// A component that reads the density from script (`VirtualTree`'s rows) hears of it from
		// a mutation observer and renders again in microtasks, all run before the next frame (of
		// a root font size, it hears later, from a resize observer: a test waits for that).
		await new Promise((resolve) => requestAnimationFrame(resolve));
		// What the change animates ends first (with motion, a collapsed sidebar's width too):
		// finite animations only, as a spinner's never ends.
		const finite = document
			.getAnimations()
			.filter((animation) => animation.effect?.getTiming().iterations !== Infinity);
		await Promise.all(finite.map((animation) => animation.finished.catch(() => {})));
	}, rootFontSize);
}

/** An interactive element whose target is under 48 × 48 CSS px, and where it misses. */
export interface UndersizedTarget {
	/** The element's tag, its `data-slot` (or Ark's `data-scope` and `data-part`) and its name. */
	element: string;
	/** The corners and edge midpoints of the centred 48 px square that don't hit it. */
	misses: string[];
}

/**
 * Every interactive element inside `scope` whose target doesn't hold the 48 × 48 CSS px square
 * centred on it: at the square's centre, a corner or an edge's middle, a tap would land on
 * something else. The target is what the browser's hit test returns as the topmost element there,
 * so a neighbour's hit area laid over it, clipping and rounded corners all count. Each element is
 * scrolled to the middle of the window first, so the square is on screen.
 *
 * Interactive means a native control or link, or an element with an interactive role. Some are
 * measured by a larger part that takes their press: an Ark checkbox, radio, switch or segment,
 * whose input is hidden, by its root or item, the label any press on toggles it; an input inside a
 * field's frame (`data-field-frame`) with that frame's border and padding, which pass it a press (a
 * tap on a control inside the frame, such as a clear button, is a miss); a slider's thumb by the
 * part a press anywhere on works the slider (a slider's control, a colour picker's channel slider
 * or area). A link or button stretched over a card by its `::after` (an `::after` as wide as its
 * containing block) is measured at that card's centre, and only a tap on the link (its `::after`
 * included) counts. Not measured: an input hidden from sight, an element the pointer passes through
 * (`pointer-events: none`, as a disabled button is), one whose centre is clipped out of sight by an
 * ancestor (a carousel's other slides), and a link inside running text, which WCAG leaves at the
 * text's size. Fails when `scope` holds no interactive element, which would mean the selector no
 * longer matches.
 *
 * The page settles first (fonts, animations, and its targets' boxes still across two frames). An
 * edge's middle is sampled 1 px inside the square, and a corner 2 px inside, where no sub-pixel
 * position of a 48 px box can put it on the other side.
 */
export async function undersizedTargets(scope: Locator): Promise<UndersizedTarget[]> {
	const result = await scope.evaluate(async (root) => {
		const interactive = [
			'a[href]',
			'button',
			'input:not([type=hidden])',
			'select',
			'textarea',
			'summary',
			'[contenteditable=true]',
			...[
				'button',
				'link',
				'tab',
				'menuitem',
				'menuitemcheckbox',
				'menuitemradio',
				'option',
				'slider',
				'spinbutton',
				'combobox',
				'treeitem'
			].map((role) => `[role=${role}]`),
			'[data-scope=checkbox][data-part=root]',
			'[data-scope=switch][data-part=root]',
			'[data-scope=radio-group][data-part=item]',
			'[data-scope=segment-group][data-part=item]'
		].join(',');
		const toggleInput = [
			'[data-scope=checkbox] input',
			'[data-scope=switch] input',
			'[data-scope=radio-group] input',
			'[data-scope=segment-group] input'
		].join(',');
		// The part a press moves a slider's thumb to, which is its target: a slider's control, a
		// colour picker's channel slider or area.
		const pressedForThumb =
			'[data-scope=slider][data-part=control], [data-part=channel-slider], [data-part=area]';
		// An edge's middle 1 px inside the square: the hit test snaps a point to the whole pixel,
		// which a point half a pixel inside would put on the neighbour. A corner lies on two edges
		// at once, whose positions are rarely whole pixels: 1 px inside, it falls on either side of
		// a box whose edge is 48 px from the opposite one, depending on where the layout puts it;
		// 2 px inside, it never does.
		const reach = 24 - 1;
		const cornerReach = 24 - 2;
		const nameOf = (element: Element) => {
			const slot = element.getAttribute('data-slot');
			const part = element.getAttribute('data-part');
			const scopeName = element.getAttribute('data-scope');
			const label =
				element.getAttribute('aria-label') ?? element.textContent?.trim().slice(0, 30) ?? '';
			const kind = slot ?? (scopeName && part ? `${scopeName}:${part}` : '');
			return `<${element.tagName.toLowerCase()}${kind ? ` ${kind}` : ''}> "${label}"`;
		};
		const isStretched = (element: Element) => {
			if (!(element instanceof HTMLElement) || !element.offsetParent) return false;
			const after = getComputedStyle(element, '::after');
			const card = element.offsetParent.getBoundingClientRect();
			return (
				after.content !== 'none' &&
				after.position === 'absolute' &&
				Math.abs(parseFloat(after.width) - card.width) <= 2
			);
		};
		// How an element is measured: the box its square is centred on, and which hits outside
		// the element itself still reach it.
		const measureOf = (element: Element) => {
			const frame = element.matches('input') ? element.closest('[data-field-frame]') : null;
			if (frame) {
				// The frame passes on a press on itself only, not on a control inside it.
				return { centred: element, reachesPart: (hit: Element) => hit === frame };
			}
			const slider = element.matches('[role=slider]') ? element.closest(pressedForThumb) : null;
			if (slider) return { centred: slider, reachesPart: (hit: Element) => slider.contains(hit) };
			if (isStretched(element) && element instanceof HTMLElement && element.offsetParent) {
				return { centred: element.offsetParent, reachesPart: () => false };
			}
			return { centred: element, reachesPart: () => false };
		};
		// The part of the box no ancestor clips away, in the window. An ancestor clips the box
		// only along its chain of containing blocks: an absolute box escapes the ancestors up to
		// its positioned one, a fixed box all of them.
		const visibleBox = (element: Element) => {
			let { left, top, right, bottom } = element.getBoundingClientRect();
			left = Math.max(left, 0);
			top = Math.max(top, 0);
			right = Math.min(right, innerWidth);
			bottom = Math.min(bottom, innerHeight);
			let position = getComputedStyle(element).position;
			for (
				let node = element.parentElement;
				node && position !== 'fixed';
				node = node.parentElement
			) {
				const style = getComputedStyle(node);
				const contains =
					position !== 'absolute' || style.position !== 'static' || style.transform !== 'none';
				if (!contains) continue;
				position = style.position;
				if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
				const clip = node.getBoundingClientRect();
				left = Math.max(left, clip.left);
				top = Math.max(top, clip.top);
				right = Math.min(right, clip.right);
				bottom = Math.min(bottom, clip.bottom);
			}
			return { left, top, right, bottom };
		};
		// The page settles before any point is sampled: its fonts loaded, its finite animations
		// ended (a spinner's never does), and the boxes of its targets unchanged across two
		// frames. A component that lays itself out again from a resize observer, such as a scroll
		// area showing its scrollbar once its content overflows, does so a frame after a change.
		const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
		const layoutText = () =>
			JSON.stringify([
				document.documentElement.scrollWidth,
				document.documentElement.scrollHeight,
				...[...root.querySelectorAll(interactive)].map((element) => {
					const { left, top, width, height } = element.getBoundingClientRect();
					return [left + scrollX, top + scrollY, width, height];
				})
			]);
		await document.fonts.ready;
		// A page whose targets never stop moving fails here, rather than being sampled mid-way.
		for (let attempt = 0; ; attempt++) {
			if (attempt === 30) throw new Error('the targets keep moving: the page never settles');
			const finite = document
				.getAnimations()
				.filter((animation) => animation.effect?.getTiming().iterations !== Infinity);
			await Promise.all(finite.map((animation) => animation.finished.catch(() => {})));
			const before = layoutText();
			await frame();
			await frame();
			if (layoutText() === before) break;
		}
		const undersized: { element: string; misses: string[] }[] = [];
		let measured = 0;
		for (const element of root.querySelectorAll(interactive)) {
			if (element.matches(toggleInput)) continue;
			if (!element.checkVisibility({ visibilityProperty: true })) continue;
			if (getComputedStyle(element).pointerEvents === 'none') continue;
			if (element.tagName === 'A' && getComputedStyle(element).display === 'inline') continue;
			const { centred, reachesPart } = measureOf(element);
			const reaches = (pointX: number, pointY: number) => {
				const hit = document.elementFromPoint(pointX, pointY);
				return hit !== null && (element.contains(hit) || reachesPart(hit));
			};
			const box = centred.getBoundingClientRect();
			if (box.width < 2 || box.height < 2) continue;
			centred.scrollIntoView({ block: 'center', inline: 'center' });
			const { left, top, width, height } = centred.getBoundingClientRect();
			const x = left + width / 2;
			const y = top + height / 2;
			const shown = visibleBox(centred);
			if (x < shown.left || x >= shown.right || y < shown.top || y >= shown.bottom) continue;
			measured += 1;
			const points = {
				centre: [x, y],
				'top left': [x - cornerReach, y - cornerReach],
				top: [x, y - reach],
				'top right': [x + cornerReach, y - cornerReach],
				right: [x + reach, y],
				'bottom right': [x + cornerReach, y + cornerReach],
				bottom: [x, y + reach],
				'bottom left': [x - cornerReach, y + cornerReach],
				left: [x - reach, y]
			} as const;
			const misses = Object.entries(points)
				.filter(([, [pointX, pointY]]) => !reaches(pointX, pointY))
				.map(([where]) => where);
			if (misses.length > 0) undersized.push({ element: nameOf(element), misses });
		}
		return { undersized, measured };
	});
	if (result.measured === 0) throw new Error(`${scope} holds no interactive element`);
	return result.undersized;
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

/**
 * Presses what scrubs a number field (`scrubber`: an axis letter, a number's name) and drags it by
 * `steps` moves of `pixels` each, to the right when positive, with the modifiers held, without letting
 * it go (`page.mouse.up()` does). The moves are sent with their movement, which the scrubber reads.
 */
export async function dragScrubber(
	page: Page,
	scrubber: Locator,
	steps: number,
	{ pixels = 4, ...modifier }: { pixels?: number; shiftKey?: boolean; altKey?: boolean } = {}
) {
	// Headless Chromium has no pointer to lock: it reports the lock as a move to the page's corner,
	// which would scrub, and a real one doesn't.
	await page.evaluate(() => (document.body.requestPointerLock = async () => {}));
	const box = await boxOf(scrubber);
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await expect(page.locator('html')).toHaveCSS('cursor', 'ew-resize');
	await page.evaluate(
		async ([steps, pixels, modifier]) => {
			// The scrubber starts listening in the frame after the press.
			await new Promise((resolve) => requestAnimationFrame(resolve));
			for (let move = 0; move < Math.abs(steps); move++) {
				document.dispatchEvent(
					new MouseEvent('mousemove', {
						movementX: pixels * Math.sign(steps),
						bubbles: true,
						...modifier
					})
				);
			}
		},
		[steps, pixels, modifier] as const
	);
}

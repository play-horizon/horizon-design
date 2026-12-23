/**
 * Browser tests of `Tooltip`, on its docs page: it zooms in from its trigger as it shows, and out
 * toward it as it hides rather than vanishing; shown on keyboard focus, it stays as the focus
 * scrolls its trigger into view, and hides while its trigger is out of sight; shown under the
 * pointer, it closes when the page scrolls, a trigger focused by a click too, but not on a trigger
 * the keyboard focused; the pointer goes through it to what it covers, unless it is interactive. Its
 * code (Ark's tooltip machine and the positioning) loads only once the pointer rests on a trigger,
 * in one import for every tooltip of the page, and never on a tap; a trigger a hover transform grows
 * while that code loads opens its tooltip once it has.
 * Animations are frozen at their start (Chrome DevTools Protocol),
 * so the one a tooltip plays is read however long the test takes.
 * @module
 */
import { expect, test, type Locator, type Page, type Response } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	openDocsPage,
	pointTo,
	resizeWindow,
	scrollIntoView,
	scrollPageALittle,
	scrollPageBy,
	styleOf
} from '../../../test/browser.js';

/** The Search button, whose tooltip's content is a snippet, and the icon button before it. */
function searchAndBefore(page: Page) {
	return {
		before: cardTitled(page, 'On an icon button, on each side').getByRole('button', {
			name: 'Move left'
		}),
		trigger: cardTitled(page, 'Snippet content').getByRole('button', { name: 'Search' }),
		tooltip: page.getByRole('tooltip', { name: 'Open it with Ctrl K' })
	};
}

/**
 * Opens the tooltip page in a window just tall enough to show the Search button and the button
 * before it, with 16 px to spare at each end (so the page scrolls, and the focus scrolls nothing),
 * then tabs from that button to Search, whose tooltip shows.
 */
async function tabToSearch(page: Page) {
	await openDocsPage(page, 'tooltip');
	const { before, trigger, tooltip } = searchAndBefore(page);
	const top = (await boxOf(before)).y;
	const end = await boxOf(trigger);
	const pageTop = (await boxOf(page.locator('main'))).y;
	await resizeWindow(page, {
		width: 1280,
		height: Math.ceil(pageTop + end.y + end.height - top + 32)
	});
	await scrollIntoView(before, 'start');
	await scrollPageBy(page, -16);
	await before.focus();
	await page.keyboard.press('Tab');
	await expect(trigger).toBeFocused();
	await expect(tooltip).toBeVisible();
	return { trigger, tooltip };
}

/** Opens the tooltip page in a short window, with the Cloud saves button in the middle of it. */
async function cloudSavesInView(page: Page) {
	await openDocsPage(page, 'tooltip');
	await resizeWindow(page, { width: 1280, height: 400 });
	const trigger = cardTitled(page, 'Its own trigger').getByRole('button', { name: 'Cloud saves' });
	await scrollIntoView(trigger);
	return {
		trigger,
		tooltip: page.getByRole('tooltip', { name: 'Saved games sync to every device.' })
	};
}

/** Freezes every animation of `page` at its start, with motion no longer reduced. */
async function freezeAnimations(page: Page): Promise<void> {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	const session = await page.context().newCDPSession(page);
	await session.send('Animation.enable');
	await session.send('Animation.setPlaybackRate', { playbackRate: 0 });
}

test('a tooltip zooms in from its trigger and out toward it', async ({ page }) => {
	await openDocsPage(page, 'tooltip');
	await freezeAnimations(page);
	const trigger = cardTitled(page, 'Its own trigger').getByRole('button', { name: 'Cloud saves' });
	await trigger.focus();
	const tooltip = page.getByRole('tooltip', { name: 'Saved games sync to every device.' });
	await expect(tooltip).toHaveAttribute('data-state', 'open');
	expect(await styleOf(tooltip, 'animation-name')).toBe('zoom-in');
	// Shown above its trigger, it grows from the middle of the trigger's top edge: Ark's 8 px gap
	// below its own bottom edge (its layout size, which the frozen zoom doesn't scale).
	const [width, height] = await tooltip.evaluate((element) => [
		(element as HTMLElement).offsetWidth,
		(element as HTMLElement).offsetHeight
	]);
	const [originX, originY] = (await styleOf(tooltip, 'transform-origin'))
		.split(' ')
		.map(parseFloat);
	expect(originX).toBeCloseTo(width / 2, 0);
	expect(originY).toBeCloseTo(height + 8, 0);

	await page.keyboard.press('Escape');
	await expect(tooltip).toHaveAttribute('data-state', 'closed');
	// Still shown while it fades out: Ark removes it once the animation ends.
	await expect(tooltip).toBeVisible();
	expect(await styleOf(tooltip, 'animation-name')).toBe('zoom-out');
});

test('a tooltip shown on keyboard focus stays as the focus scrolls its trigger into view', async ({
	page
}) => {
	await openDocsPage(page, 'tooltip');
	const { before, trigger, tooltip } = searchAndBefore(page);
	// The page ends at the button before, so the next one, the trigger, is out of sight.
	await resizeWindow(page, { width: 1280, height: 400 });
	await scrollIntoView(before, 'end');
	// The test needs the Tab to scroll: it waits for that scroll.
	await expect(trigger).not.toBeInViewport();
	await before.focus();
	const main = page.locator('main');
	const scrolled = await main.evaluateHandle((element) => ({
		done: new Promise((resolve) => element.addEventListener('scroll', resolve, { once: true }))
	}));
	await page.keyboard.press('Tab');
	await expect(trigger).toBeFocused();
	// The focus scrolls the trigger into view; the scroll event comes after the tooltip opened.
	await scrolled.evaluate((listener) => listener.done);
	await expect(tooltip).toHaveAttribute('data-state', 'open');
	await expect(tooltip).toBeVisible();
});

test('a tooltip shown under the pointer closes when the page scrolls', async ({ page }) => {
	const { trigger, tooltip } = await cloudSavesInView(page);
	await trigger.hover();
	await expect(tooltip).toBeVisible();
	await scrollPageALittle(page);
	await expect(tooltip).toBeHidden();
});

test('a tooltip shown under the pointer on a trigger focused by a click closes when the page scrolls', async ({
	page
}) => {
	const { trigger, tooltip } = await cloudSavesInView(page);
	// The click focuses the trigger and closes its tooltip; the pointer leaves and comes back.
	await trigger.click();
	await expect(trigger).toBeFocused();
	await page.mouse.move(0, 0);
	await trigger.hover();
	await expect(tooltip).toBeVisible();
	await scrollPageALittle(page);
	await expect(tooltip).toBeHidden();
});

test('a tooltip shown on keyboard focus hides while its trigger is out of sight', async ({
	page
}) => {
	const { trigger, tooltip } = await tabToSearch(page);
	// Found by its text, which a hidden tooltip keeps: hidden, it leaves the accessibility tree.
	const positioner = page.locator('[data-scope=tooltip][data-part=positioner]', {
		has: page.getByText('Open it with Ctrl K')
	});
	// Far enough for the trigger's top to pass below the page's end.
	const distance = await trigger.evaluate((element) => {
		const main = element.closest('main');
		if (!main) throw new Error('The trigger is outside the page');
		return Math.ceil(main.getBoundingClientRect().bottom - element.getBoundingClientRect().top) + 1;
	});
	await scrollPageBy(page, -distance);
	// Still open, the focus being on its trigger, but hidden while the trigger is out of sight:
	// read through the positioner, as the hidden tooltip has no role a locator could find.
	await expect(positioner.locator('[data-part=content]')).toHaveAttribute('data-state', 'open');
	await expect(positioner).toHaveCSS('visibility', 'hidden');
	await scrollPageBy(page, distance);
	await expect(positioner).toHaveCSS('visibility', 'visible');
	await expect(tooltip).toBeVisible();
});

test('a tooltip the pointer opens on a trigger the keyboard focused stays when the page scrolls', async ({
	page
}) => {
	const { trigger, tooltip } = await tabToSearch(page);
	// Escape closes it, the focus staying; the pointer opens it again.
	await page.keyboard.press('Escape');
	await expect(tooltip).toBeHidden();
	await trigger.hover();
	await expect(tooltip).toBeVisible();
	await scrollPageALittle(page);
	await expect(tooltip).toHaveAttribute('data-state', 'open');
});

/**
 * Whether the pointer, at the middle of `tooltip`, meets the tooltip (or the element that places
 * it) rather than the page under it.
 */
function takesPointer(tooltip: Locator): Promise<boolean> {
	return tooltip.evaluate((element) => {
		const { left, top, width, height } = element.getBoundingClientRect();
		const hit = document.elementFromPoint(left + width / 2, top + height / 2);
		if (!hit) throw new Error('The middle of the tooltip is outside the window');
		return hit.closest('[data-scope=tooltip][data-part=positioner]') !== null;
	});
}

test('the pointer goes through a tooltip, unless it is interactive', async ({ page }) => {
	await openDocsPage(page, 'tooltip');
	const playground = page.locator('[data-slot=playground]');
	const trigger = playground.getByRole('button', { name: 'Hover me' });
	const tooltip = page.getByRole('tooltip', {
		name: 'Tooltips give a short hint about a control.'
	});
	await pointTo(trigger);
	// Ark lets the pointer through any tooltip it hasn't placed yet.
	await expect(tooltip).toHaveAttribute('data-placement', 'top');
	await expect(tooltip).toBeInViewport();
	expect(await takesPointer(tooltip)).toBe(false);

	await page.mouse.move(0, 0);
	await expect(tooltip).toBeHidden();
	await playground.getByRole('switch', { name: 'interactive', exact: true }).click({ force: true });
	await pointTo(trigger);
	await expect(tooltip).toHaveAttribute('data-placement', 'top');
	await expect(tooltip).toBeInViewport();
	expect(await takesPointer(tooltip)).toBe(true);
});

/**
 * Records which of the scripts `page` loads hold the tooltip's machine and its positioning, read
 * by strings only their code holds (zag's tooltip machine, Floating UI's `hide` middleware).
 */
function recordTooltipCode(page: Page) {
	const bodies: Promise<string>[] = [];
	page.on('response', (response: Response) => {
		if (response.request().resourceType() === 'script') bodies.push(response.text());
	});
	return async () => {
		const scripts = await Promise.all(bodies);
		return {
			machine: scripts.filter((script) => script.includes('hasPointerMoveOpened')).length,
			positioning: scripts.filter((script) => script.includes('referenceHidden')).length
		};
	};
}

test("a tooltip's code loads once the pointer rests on a trigger, once for every tooltip", async ({
	page
}) => {
	const loaded = recordTooltipCode(page);
	await openDocsPage(page, 'tooltip');
	expect(await loaded()).toEqual({ machine: 0, positioning: 0 });

	const { trigger, tooltip } = await cloudSavesInView(page);
	await trigger.hover();
	await expect(tooltip).toBeVisible();
	expect(await loaded()).toEqual({ machine: 1, positioning: 1 });

	// The pointer leaves, so no later scroll brings a trigger under it.
	await page.mouse.move(0, 0);
	await expect(tooltip).toBeHidden();
	const { before } = searchAndBefore(page);
	await scrollIntoView(before);
	await before.hover();
	await expect(page.getByRole('tooltip', { name: 'Move left' })).toBeVisible();
	expect(await loaded()).toEqual({ machine: 1, positioning: 1 });
});

test("a tap loads no tooltip's code", async ({ browser }) => {
	const context = await browser.newContext({
		hasTouch: true,
		viewport: { width: 1280, height: 900 }
	});
	const page = await context.newPage();
	const loaded = recordTooltipCode(page);
	await openDocsPage(page, 'tooltip');
	const trigger = cardTitled(page, 'Its own trigger').getByRole('button', { name: 'Cloud saves' });
	await trigger.tap();
	await expect(trigger).toBeFocused();
	expect(await loaded()).toEqual({ machine: 0, positioning: 0 });
	await expect(page.getByRole('tooltip')).toHaveCount(0);
	await context.close();
});

test('a trigger that grows under the pointer while the tooltip loads opens its tooltip', async ({
	page
}) => {
	// The tooltip's code arrives only once the trigger has grown, as on a slow network.
	let release = () => {};
	const grown = new Promise<void>((resolve) => (release = resolve));
	await page.route(/\.js$/, async (route) => {
		const response = await route.fetch();
		const body = await response.text();
		if (body.includes('hasPointerMoveOpened')) await grown;
		await route.fulfill({ response, body });
	});
	const { trigger, tooltip } = await cloudSavesInView(page);
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.addStyleTag({
		content: 'button:hover { transform: scale(1.1); transition: transform 150ms; }'
	});
	await trigger.hover();
	await trigger.evaluate((element) =>
		Promise.all(element.getAnimations().map((animation) => animation.finished))
	);
	release();
	await expect(tooltip).toBeVisible();
});

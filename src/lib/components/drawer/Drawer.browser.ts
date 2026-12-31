/**
 * Browser tests of `Drawer`, on its docs page: the close button is a 26 px square centred on the
 * title's first line, and a long title wraps before it; the footer is the overlays' band; the
 * panel is rounded on its inner edge as `Sheet` is (14 px); opened with the keyboard, it focuses
 * its first field; `DrawerClose`'s icon form is a 26 px square too; long content scrolls in its body
 * alone; and a swipe the app refuses to close it for comes back.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	isNear,
	openDocsPage,
	pixelAt,
	restingBoxOf,
	styleOf,
	tokenRgb
} from '../../../test/browser.js';
import { expectCloseOnTitle, expectFooterBand } from '../../../test/overlay.js';
import { expectOnlyBodyScrolls } from '../../../test/scrolling.js';

/** Drags `drawer` most of its width to the right, with the mouse, and lets it go. */
async function swipeAway(page: Page, drawer: Locator) {
	const box = await restingBoxOf(drawer);
	const y = box.y + box.height * 0.6;
	await page.mouse.move(box.x + 20, y);
	await page.mouse.down();
	await page.mouse.move(box.x + 60, y, { steps: 4 });
	await page.mouse.move(box.x + box.width * 0.9, y, { steps: 8 });
	expect((await boxOf(drawer)).x).toBeGreaterThan(box.x + 200);
	await page.mouse.up();
}

test('the close button sits on the title’s line, over a footer band', async ({ page }) => {
	await openDocsPage(page, 'drawer');
	await cardTitled(page, 'Filters').getByRole('button').first().click();
	const drawer = page.getByRole('dialog', { name: 'Filters' });
	await expect(drawer).toBeVisible();
	await expectCloseOnTitle(
		drawer.getByRole('button', { name: 'Close' }),
		drawer.getByRole('heading', { name: 'Filters' })
	);
	await expectFooterBand(page, drawer.locator('[data-slot=drawer-footer]'));
});

test('it is rounded on its inner edge, as a sheet from the right is', async ({ page }) => {
	await openDocsPage(page, 'drawer');
	await cardTitled(page, 'Filters').getByRole('button').first().click();
	const drawer = page.getByRole('dialog', { name: 'Filters' });
	await restingBoxOf(drawer);
	// `rounded-xl`: 14 px on the inner (left) corners, square on the window's edge.
	expect(await styleOf(drawer, 'border-top-left-radius')).toBe('14px');
	expect(await styleOf(drawer, 'border-bottom-left-radius')).toBe('14px');
	expect(await styleOf(drawer, 'border-top-right-radius')).toBe('0px');
});

test('opened with the keyboard, it shows the whole ring of its first field', async ({ page }) => {
	await openDocsPage(page, 'drawer');
	await cardTitled(page, 'Filters').getByRole('button').first().focus();
	await page.keyboard.press('Enter');
	const drawer = page.getByRole('dialog', { name: 'Filters' });
	await expect(drawer.getByRole('checkbox', { name: 'Multiplayer' })).toBeFocused();
	await expect(page.getByRole('tooltip')).toHaveCount(0);
	// The top of the ring is outside the checkbox but must still be inside the scroller.
	const box = await restingBoxOf(
		drawer.locator('[data-scope=checkbox][data-part=control]').first()
	);
	const ring = await pixelAt(page, box.x + box.width / 2, box.y - 3);
	expect(isNear(ring, await tokenRgb(page, '--primary'))).toBe(true);
});

test('the icon form of DrawerClose has the same room as the built-in button', async ({ page }) => {
	await openDocsPage(page, 'drawer');
	await cardTitled(page, 'Opened from outside')
		.getByRole('button', { name: 'Show friends' })
		.click();
	const drawer = page.getByRole('dialog', { name: 'Friends' });
	const close = drawer.getByRole('button', { name: 'Close the friends' });
	const heading = drawer.getByRole('heading');
	await expectCloseOnTitle(close, heading);
	const title = await boxOf(heading);
	expect(title.x + title.width).toBeLessThanOrEqual((await boxOf(close)).x);
});

test('a long title wraps before the close button', async ({ page }) => {
	await openDocsPage(page, 'drawer');
	const card = cardTitled(page, 'Long title');
	await card.getByRole('button', { name: 'Open a drawer with a long title' }).click();
	const drawer = page.getByRole('dialog', { name: /^Players in this world/ });
	await expect(drawer).toBeVisible();
	const heading = drawer.getByRole('heading');
	// Measured as it slides in, the title would be further out than the button read after it.
	await restingBoxOf(drawer);
	const title = await boxOf(heading);
	const close = await boxOf(drawer.getByRole('button', { name: 'Close' }).first());
	const lineHeight = parseFloat(await styleOf(heading, 'line-height'));
	expect(title.height).toBeGreaterThanOrEqual(2 * lineHeight - 1);
	expect(title.x + title.width).toBeLessThanOrEqual(close.x);
	expect(Math.abs(close.y + close.height / 2 - (title.y + lineHeight / 2))).toBeLessThanOrEqual(1);
});

test('long content scrolls in the body, the title staying in view', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 500 });
	await openDocsPage(page, 'drawer');
	await cardTitled(page, 'Long content')
		.getByRole('button', { name: 'Choose the notifications' })
		.click();
	const drawer = page.getByRole('dialog', { name: 'Notifications' });
	await expect(drawer).toBeVisible();
	await expectOnlyBodyScrolls(
		drawer,
		drawer.locator('[data-slot=drawer-body]'),
		drawer.getByRole('switch', { name: 'Notify me of event 40' })
	);
	await expect(drawer.getByText('Notifications', { exact: true })).toBeInViewport();
});

test('a swipe comes back when the app refuses to close it, and closes it otherwise', async ({
	page
}) => {
	await openDocsPage(page, 'drawer');
	await cardTitled(page, 'Kept open').getByRole('button', { name: 'Change the name' }).click();
	const drawer = page.getByRole('dialog', { name: 'Name' });
	const resting = await restingBoxOf(drawer);
	for (let swipe = 0; swipe < 2; swipe++) {
		await swipeAway(page, drawer);
		// The pointer hasn't moved since: nothing but the refusal brings the drawer back.
		await expect.poll(async () => (await boxOf(drawer)).x).toBe(resting.x);
		await expect(drawer).toHaveAttribute('data-state', 'open');
		await expect(drawer).not.toHaveAttribute('data-dragging');
	}

	await drawer.getByText('Keep it open').click();
	await swipeAway(page, drawer);
	await expect(drawer).toBeHidden();
});

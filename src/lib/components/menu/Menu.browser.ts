/**
 * Browser tests of `Menu`, on its docs page: a menu closed with the mouse gives the focus back to
 * its trigger without a focus ring, and one closed with the keyboard with it; a menu stays inside
 * the window, its long labels wrapped and its items scrolled when they don't fit; it grows from its
 * trigger; and icon items are moved through with the arrow keys, each named by its tooltip, shown
 * while the keyboard highlights it; and a menu and a context menu opened in a sheet are over it.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	openDocsPage,
	restingBoxOf,
	styleOf,
	pointTo
} from '../../../test/browser.js';

/** The "Account" menu's trigger, in the "Triggers and surfaces" card. */
function accountTrigger(page: Page): Locator {
	return cardTitled(page, 'Triggers and surfaces').getByRole('button', { name: 'Account' });
}

/** Whether `locator` has the focus, and whether it shows the focus ring. */
function focusOf(locator: Locator): Promise<{ focused: boolean; ring: boolean }> {
	return locator.evaluate((element) => ({
		focused: document.activeElement === element,
		ring: element.matches(':focus-visible')
	}));
}

/**
 * Opens the "Account" menu with a click and waits for it to rest: its zoom-in ended and two frames
 * past it. Ark listens for a press outside the menu only from a timer it sets once the menu is
 * shown, so a click sent as soon as the menu is visible could come before it listens.
 */
async function openWithClick(page: Page): Promise<Locator> {
	await accountTrigger(page).click();
	const menu = page.getByRole('menu');
	await expect(menu).toBeVisible();
	await restingBoxOf(menu);
	return menu;
}

test('choosing an item with the mouse gives the focus back without a ring', async ({ page }) => {
	await openDocsPage(page, 'menu');
	const menu = await openWithClick(page);
	await menu.getByRole('menuitem', { name: 'Profile' }).click();
	await expect(menu).toBeHidden();
	await expect.poll(() => focusOf(accountTrigger(page))).toEqual({ focused: true, ring: false });
});

test('a click outside the menu gives the focus back without a ring', async ({ page }) => {
	await openDocsPage(page, 'menu');
	const menu = await openWithClick(page);
	await page.mouse.click(5, 300);
	await expect(menu).toBeHidden();
	await expect.poll(() => focusOf(accountTrigger(page))).toEqual({ focused: true, ring: false });
});

test('closing the menu with its trigger leaves no ring', async ({ page }) => {
	await openDocsPage(page, 'menu');
	const menu = await openWithClick(page);
	await accountTrigger(page).click();
	await expect(menu).toBeHidden();
	await expect.poll(() => focusOf(accountTrigger(page))).toEqual({ focused: true, ring: false });
});

test('Escape gives the focus back with the ring', async ({ page }) => {
	await openDocsPage(page, 'menu');
	const menu = await openWithClick(page);
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
	await expect.poll(() => focusOf(accountTrigger(page))).toEqual({ focused: true, ring: true });
});

test('a long label wraps inside a narrow window', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await openDocsPage(page, 'menu');
	await cardTitled(page, 'Long and tall menus').getByRole('button', { name: 'Long label' }).click();
	const menu = page.getByRole('menu');
	await expect(menu).toBeVisible();
	const box = await restingBoxOf(menu);
	expect(box.x).toBeGreaterThanOrEqual(0);
	expect(box.x + box.width).toBeLessThanOrEqual(390);
	const item = await boxOf(menu.getByRole('menuitem', { name: /^Delete the game/ }));
	expect(item.x + item.width).toBeLessThanOrEqual(box.x + box.width);
	// Wrapped onto two lines or more: taller than the 30 px of a one-line item.
	expect(item.height).toBeGreaterThan(30);
});

test('a menu taller than the window scrolls inside it', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 600 });
	await openDocsPage(page, 'menu');
	await cardTitled(page, 'Long and tall menus').getByRole('button', { name: 'Many items' }).click();
	const menu = page.getByRole('menu');
	await expect(menu).toBeVisible();
	const box = await restingBoxOf(menu);
	expect(box.y).toBeGreaterThanOrEqual(0);
	expect(box.y + box.height).toBeLessThanOrEqual(600);
	const last = menu.getByRole('menuitem', { name: 'World 40' });
	await last.scrollIntoViewIfNeeded();
	const item = await boxOf(last);
	expect(item.y).toBeGreaterThanOrEqual(box.y);
	expect(item.y + item.height).toBeLessThanOrEqual(box.y + box.height);
});

test('the menu grows from its trigger', async ({ page }) => {
	await openDocsPage(page, 'menu');
	const menu = await openWithClick(page);
	// Placed below the trigger, it grows from the middle of the trigger's bottom edge: Ark's 8 px
	// gap above its own top edge.
	const box = await restingBoxOf(menu);
	const trigger = await boxOf(accountTrigger(page));
	const [originX, originY] = (await styleOf(menu, 'transform-origin')).split(' ').map(parseFloat);
	expect(originX).toBeCloseTo(trigger.x + trigger.width / 2 - box.x, 0);
	expect(originY).toBeCloseTo(-8, 0);
});

test('icon items are moved through with the arrow keys, each named by its tooltip', async ({
	page
}) => {
	await openDocsPage(page, 'menu');
	await cardTitled(page, 'Icon items').getByRole('button', { name: 'React' }).focus();
	await page.keyboard.press('Enter');
	const menu = page.getByRole('menu');
	const like = menu.getByRole('menuitem', { name: 'Like' });
	await expect(like).toHaveAttribute('data-highlighted', '');
	await page.keyboard.press('ArrowDown');
	await expect(menu.getByRole('menuitem', { name: 'Love' })).toHaveAttribute(
		'data-highlighted',
		''
	);
	await pointTo(like);
	await expect(page.getByRole('tooltip', { name: 'Like' })).toBeVisible();
	const box = await boxOf(like);
	expect(box.width).toBeCloseTo(30, 0);
	expect(box.height).toBeCloseTo(30, 0);
});

test('an icon item shows its tooltip while the keyboard highlights it', async ({ page }) => {
	await openDocsPage(page, 'menu');
	await cardTitled(page, 'Icon items').getByRole('button', { name: 'React' }).focus();
	await page.keyboard.press('Enter');
	const menu = page.getByRole('menu');
	await expect(menu.getByRole('menuitem', { name: 'Like' })).toHaveAttribute(
		'data-highlighted',
		''
	);
	await expect(page.getByRole('tooltip', { name: 'Like' })).toBeVisible();

	await page.keyboard.press('ArrowDown');
	await expect(page.getByRole('tooltip', { name: 'Love' })).toBeVisible();
	await expect(page.getByRole('tooltip')).toHaveCount(1);
});

test('a menu and a context menu opened in a sheet are drawn over it', async ({ page }) => {
	await openDocsPage(page, 'sheet');
	await cardTitled(page, 'Menus inside').getByRole('button', { name: 'Open the world' }).click();
	const sheet = page.getByRole('dialog', { name: 'World' });
	await restingBoxOf(sheet);

	await sheet.getByRole('button', { name: 'Actions' }).click();
	// A click fails when another element covers the item.
	await page.getByRole('menuitem', { name: 'Rename' }).click();
	await expect(page.getByRole('menu')).toBeHidden();

	await sheet.getByText('Right-click the terrain.').click({ button: 'right' });
	await page.getByRole('menuitem', { name: 'Delete the terrain' }).click();
	await expect(page.getByRole('menu')).toBeHidden();
	await expect(sheet).toBeVisible();
});

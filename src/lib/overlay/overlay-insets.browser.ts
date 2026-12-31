/**
 * Browser tests of the edges an app keeps clear (`--overlay-inset-top` and the other three): an
 * overlay anchored to a trigger in a corner flips and shifts to stay inside them, a long list takes
 * its height from what is left, and panels reach the window's edges while their contents stay
 * inside the reserved area.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	openDocsPage,
	restingBoxOf,
	scrollIntoView
} from '../../test/browser.js';

/** The window of the tests (the configuration's), and what is left of it inside the insets. */
const size = { width: 1280, height: 900 };
const left = 90;
const top = 60;
const right = size.width - 70;
// 30vh.
const bottom = size.height - 270;

/** Reserves the four edges, each its own length, the bottom one in a unit relative to the window. */
async function reserveEdges(page: Page, bottomInset = '30vh'): Promise<void> {
	await page.evaluate((bottomInset) => {
		const { style } = document.documentElement;
		style.setProperty('--overlay-inset-top', '60px');
		style.setProperty('--overlay-inset-right', '70px');
		style.setProperty('--overlay-inset-bottom', bottomInset);
		style.setProperty('--overlay-inset-left', '90px');
	}, bottomInset);
}

/** Pins `trigger` in the bottom right corner, just inside the reserved edges. */
async function pinInCorner(trigger: Locator): Promise<void> {
	// The playground's controls, beside its preview, may lie in that corner, over it.
	await trigger.page().addStyleTag({
		content: '[aria-label="Playground controls"] { visibility: hidden; }'
	});
	await trigger.evaluate((element: HTMLElement) =>
		Object.assign(element.style, {
			position: 'fixed',
			inset: 'auto 72px 272px auto',
			width: '140px',
			zIndex: '40'
		})
	);
	const box = await boxOf(trigger);
	expect(box.x + box.width).toBeCloseTo(size.width - 72, 0);
	expect(box.y + box.height).toBeCloseTo(size.height - 272, 0);
}

/** Whether `overlay`, at rest, is inside the reserved edges, to a pixel. */
async function isInside(overlay: Locator): Promise<boolean> {
	const box = await restingBoxOf(overlay);
	return (
		box.x >= left - 1 &&
		box.y >= top - 1 &&
		box.x + box.width <= right + 1 &&
		box.y + box.height <= bottom + 1
	);
}

/** The overlay's element that shows, by its slot. */
function shown(page: Page, slot: string): Locator {
	return page.locator(`[data-slot=${slot}]`).filter({ visible: true });
}

const click = (trigger: Locator) => trigger.click();
const hover = (trigger: Locator) => trigger.hover();

const anchored = [
	{ name: 'Select', id: 'select', trigger: 'select-trigger', open: click, slot: 'select-content' },
	{
		name: 'Combobox',
		id: 'combobox',
		trigger: 'combobox-input',
		open: (input: Locator) => input.press('ArrowDown'),
		slot: 'combobox-content'
	},
	{ name: 'Menu', id: 'menu', trigger: 'menu-trigger', open: click, slot: 'menu-content' },
	{
		name: 'ContextMenu',
		id: 'context-menu',
		trigger: 'context-menu-trigger',
		open: (area: Locator) => area.click({ button: 'right', position: { x: 130, y: 10 } }),
		slot: 'context-menu-content'
	},
	{
		name: 'Popover',
		id: 'popover',
		trigger: 'popover-trigger',
		open: click,
		slot: 'popover-content'
	},
	{
		name: 'HoverCard',
		id: 'hover-card',
		trigger: 'hover-card-trigger',
		open: hover,
		slot: 'hover-card-content'
	}
];

for (const { name, id, trigger, open, slot } of anchored) {
	test(`${name} stays inside the reserved edges`, async ({ page }) => {
		await openDocsPage(page, id);
		await reserveEdges(page);
		const anchor = page.locator(`main [data-slot=${trigger}]`).first();
		await pinInCorner(anchor);
		await open(anchor);
		const overlay = shown(page, slot);
		await expect(overlay).toHaveCount(1);
		expect(await isInside(overlay)).toBe(true);
	});
}

for (const { name, id, slot } of [
	{ name: 'DatePicker', id: 'date-picker', slot: 'date-picker-content' },
	{ name: 'ColorPicker', id: 'color-picker', slot: 'color-picker-content' }
]) {
	test(`${name} stays inside the reserved edges`, async ({ page }) => {
		await openDocsPage(page, id);
		await reserveEdges(page);
		const control = page.locator(`main [data-scope=${id}][data-part=control]`).first();
		await pinInCorner(control);
		await control.locator('[data-part=trigger]').click();
		const overlay = shown(page, slot);
		await expect(overlay).toHaveCount(1);
		expect(await isInside(overlay)).toBe(true);
	});
}

test('a tooltip flips below its trigger at the reserved top edge', async ({ page }) => {
	await openDocsPage(page, 'tooltip');
	await reserveEdges(page);
	const trigger = cardTitled(page, 'Its own trigger').getByRole('button');
	await trigger.evaluate((element: HTMLElement) =>
		Object.assign(element.style, { position: 'fixed', inset: '64px auto auto 92px', zIndex: '40' })
	);
	await trigger.hover();
	const tooltip = page.getByRole('tooltip');
	await expect(tooltip).toBeVisible();
	expect(await isInside(tooltip)).toBe(true);
	expect((await restingBoxOf(tooltip)).y).toBeGreaterThan((await boxOf(trigger)).y);
});

test('a long menu takes its height from what is left', async ({ page }) => {
	await openDocsPage(page, 'context-menu');
	await page.setViewportSize({ width: size.width, height: 400 });
	await reserveEdges(page, '10vh');
	const area = cardTitled(page, 'Long and many items').locator('[data-slot=context-menu-trigger]');
	await area.click({ button: 'right' });
	const menu = shown(page, 'context-menu-content');
	const box = await restingBoxOf(menu);
	expect(await menu.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
	// Its default 8 px away from the reserved edges: 60 px at the top, 10vh at the bottom.
	expect(box.y).toBeGreaterThanOrEqual(68 - 1);
	expect(box.y + box.height).toBeLessThanOrEqual(400 - 40 - 8 + 1);
});

test('a dialog is in the middle of what is left', async ({ page }) => {
	await openDocsPage(page, 'dialog');
	await reserveEdges(page);
	await cardTitled(page, 'Confirmation').getByRole('button').first().click();
	const box = await restingBoxOf(shown(page, 'dialog-content'));
	expect(box.x + box.width / 2).toBeCloseTo((left + right) / 2, 0);
	expect(box.y + box.height / 2).toBeCloseTo((top + bottom) / 2, 0);
});

test('a sheet reaches the window but keeps its contents inside the reserved edges', async ({
	page
}) => {
	await openDocsPage(page, 'sheet');
	await reserveEdges(page);
	for (const side of ['top', 'right', 'bottom', 'left'] as const) {
		await page.getByRole('button', { name: `Open from the ${side}` }).click();
		const sheet = shown(page, 'sheet-content');
		const box = await restingBoxOf(sheet);
		if (side !== 'right') expect(box.x).toBeCloseTo(0, 0);
		if (side !== 'left') expect(box.x + box.width).toBeCloseTo(size.width, 0);
		if (side !== 'bottom') expect(box.y).toBeCloseTo(0, 0);
		if (side !== 'top') expect(box.y + box.height).toBeCloseTo(size.height, 0);
		expect(await isInside(sheet.getByRole('heading'))).toBe(true);
		expect(await isInside(sheet.getByRole('button', { name: 'Close' }))).toBe(true);
		expect(await isInside(sheet.getByText('Great for side panels and mobile action sheets.'))).toBe(
			true
		);
		await page.keyboard.press('Escape');
		await expect(shown(page, 'sheet-content')).toHaveCount(0);
	}
});

test('a drawer and its footer reach the window but their controls stay inside the reserved edges', async ({
	page
}) => {
	await openDocsPage(page, 'drawer');
	await reserveEdges(page);
	await cardTitled(page, 'Filters').getByRole('button').first().click();
	const drawer = shown(page, 'drawer-content');
	const box = await restingBoxOf(drawer);
	expect(box.y).toBeCloseTo(0, 0);
	expect(box.x + box.width).toBeCloseTo(size.width, 0);
	expect(box.height).toBeCloseTo(size.height, 0);
	// The inset adds to the 24 rem panel, without narrowing the body.
	expect(box.width).toBeCloseTo(384 + size.width - right, 0);
	const footer = await boxOf(shown(page, 'drawer-footer'));
	expect(footer.x + footer.width).toBeCloseTo(size.width, 0);
	expect(footer.y + footer.height).toBeCloseTo(size.height, 0);
	expect(await isInside(drawer.getByRole('heading'))).toBe(true);
	expect(await isInside(drawer.getByRole('button', { name: 'Close' }))).toBe(true);
	expect(await isInside(drawer.getByRole('button', { name: 'Apply' }))).toBe(true);
});

for (const panel of ['sheet', 'drawer']) {
	test(`a ${panel} without a footer scrolls to the edge but keeps the last field clear`, async ({
		page
	}) => {
		await openDocsPage(page, panel);
		await reserveEdges(page);
		await page.getByRole('button', { name: 'Choose the notifications' }).click();
		const body = shown(page, `${panel}-body`);
		const box = await restingBoxOf(body);
		expect(box.y + box.height).toBeCloseTo(size.height, 0);

		const last = body.locator('[data-slot=switch]').last();
		await last.getByRole('switch').focus();
		expect(await isInside(last)).toBe(true);
		await scrollIntoView(last, 'end');
		expect(await isInside(last)).toBe(true);
	});
}

test('the command palette fits in what is left of a short window', async ({ page }) => {
	await openDocsPage(page, 'command-palette');
	await page.setViewportSize({ width: size.width, height: 540 });
	await reserveEdges(page, '10vh');
	await page.getByRole('button', { name: 'Open the palette' }).first().click();
	const box = await restingBoxOf(shown(page, 'command-palette'));
	expect(box.y).toBeCloseTo(top + 64, 0);
	// 10vh at the bottom.
	expect(box.y + box.height).toBeLessThanOrEqual(540 - 54);
});

test('a toast stays inside the reserved edges', async ({ page }) => {
	await openDocsPage(page, 'toast');
	await reserveEdges(page);
	await cardTitled(page, 'Until closed').getByRole('button').first().click();
	const toast = page.locator('[data-slot=toast]', { hasText: 'Connection lost' });
	await expect(toast).toBeVisible();
	expect(await isInside(toast)).toBe(true);
	// Narrowed to a small window, between the reserved sides.
	await page.setViewportSize({ width: 400, height: size.height });
	const box = await restingBoxOf(toast);
	expect(box.x).toBeGreaterThanOrEqual(left);
	expect(box.x + box.width).toBeLessThanOrEqual(400 - 70);
});

test('an action bar is in the middle of what is left, above the reserved edge', async ({
	page
}) => {
	await openDocsPage(page, 'action-bar');
	await reserveEdges(page);
	await page.getByRole('switch', { name: 'fixed' }).click({ force: true });
	const box = await restingBoxOf(page.getByRole('toolbar', { name: 'Selection actions' }));
	expect(box.x + box.width / 2).toBeCloseTo((left + right) / 2, 0);
	expect(box.y + box.height).toBeCloseTo(bottom - 24, 0);
});

test('floating content starts from the reserved edges', async ({ page }) => {
	await openDocsPage(page, 'float');
	await reserveEdges(page);
	for (const position of ['top-left', 'bottom-right', 'bottom-center']) {
		const float = page
			.locator('[data-slot=float]')
			.filter({ has: page.getByRole('button', { name: `New game (${position})` }) });
		// The page shows it inside a frame: against the window, as an app does.
		await float.evaluate((element: HTMLElement) => (element.style.position = 'fixed'));
		const box = await restingBoxOf(float);
		if (position === 'top-left') {
			expect(box.x).toBeCloseTo(left + 24, 0);
			expect(box.y).toBeCloseTo(top + 24, 0);
		} else if (position === 'bottom-right') {
			expect(box.x + box.width).toBeCloseTo(right - 24, 0);
			expect(box.y + box.height).toBeCloseTo(bottom - 24, 0);
		} else {
			expect(box.x + box.width / 2).toBeCloseTo((left + right) / 2, 0);
			expect(box.y + box.height).toBeCloseTo(bottom - 24, 0);
		}
	}
});

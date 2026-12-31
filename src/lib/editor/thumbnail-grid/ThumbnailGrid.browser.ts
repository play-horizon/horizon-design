/**
 * Browser tests of `ThumbnailGrid`, on its docs page: the tiles are square, share the width and stay
 * inside it; only the rows in view are in the page; the arrows move by rows and keep the chosen tile
 * in view, whole; the chosen tile stays rendered once scrolled away; and a name cut short shows whole
 * in a tooltip, under the pointer or for the chosen tile under the keyboard's focus, while one that
 * fits shows none; Space scrolls nothing; an item revealed as the grid is mounted is in view; and a
 * list has a line an item, which grows with the text, and shows the chosen item revealed as it takes the
 * grid's place; where several can be chosen, each chosen tile has its ring, and one the keys are on
 * without it being chosen, an outline; the grid has a ring for the keyboard alone; and a caption takes
 * its line under the name.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import { boxOf, openDocsPage, pointTo } from '../../../test/browser.js';

const gridOf = (page: Page) => page.getByRole('listbox', { name: 'Assets', exact: true });
const tiles = (page: Page) => gridOf(page).locator('[data-slot=thumbnail-tile]');

test('square tiles share the width, and only the rows in view are rendered', async ({ page }) => {
	await openDocsPage(page, 'thumbnail-grid');
	const grid = await boxOf(gridOf(page));
	const [first, second] = [await boxOf(tiles(page).nth(0)), await boxOf(tiles(page).nth(1))];
	const picture = await boxOf(tiles(page).first().locator(':scope > div'));
	expect(picture.width).toBeCloseTo(picture.height, 1);
	expect(picture.width).toBeGreaterThanOrEqual(84);
	expect(first.x - grid.x).toBeCloseTo(6, 1);
	expect(second.x - first.x - first.width).toBeCloseTo(6, 1);
	expect(second.y).toBe(first.y);
	const columns = await tiles(page).evaluateAll(
		(all) =>
			all.filter((tile) => tile.getBoundingClientRect().y === all[0].getBoundingClientRect().y)
				.length
	);
	// 1,001 items: the rows in view and two more, at most.
	const rowsInView = Math.ceil(grid.height / (picture.height + 34));
	expect(await tiles(page).count()).toBeLessThanOrEqual((rowsInView + 2) * columns);
	await expect(tiles(page).first()).toHaveAttribute('aria-setsize', '1001');
});

test('the keys move by rows and keep the chosen tile whole in view', async ({ page }) => {
	await openDocsPage(page, 'thumbnail-grid');
	const chosen = gridOf(page).getByRole('option', { selected: true });
	await gridOf(page).focus();
	const before = await boxOf(chosen);
	await page.keyboard.press('ArrowDown');
	const below = await boxOf(chosen);
	expect(below.x).toBeCloseTo(before.x, 1);
	expect(below.y).toBeGreaterThan(before.y + before.height);
	await page.keyboard.press('End');
	await expect(chosen).toHaveAttribute('aria-posinset', '1001');
	const [last, grid] = [await boxOf(chosen), await boxOf(gridOf(page))];
	expect(last.y).toBeGreaterThanOrEqual(grid.y);
	expect(last.y + last.height).toBeLessThanOrEqual(grid.y + grid.height + 0.5);

	// Scrolled away, it is still what the list's focus is on.
	await gridOf(page).evaluate((element) => (element.scrollTop = 0));
	await expect(tiles(page).first()).toHaveAttribute('aria-posinset', '1');
	await expect(chosen).toHaveCount(1);
});

test('a name cut short shows whole in a tooltip, one that fits shows none', async ({ page }) => {
	await openDocsPage(page, 'thumbnail-grid');
	const tooltip = page.locator('[data-slot=tooltip-content][data-state=open]');
	await pointTo(gridOf(page).getByText('Footsteps on wet gravel', { exact: true }));
	await expect(tooltip).toHaveText('Footsteps on wet gravel');
	await pointTo(gridOf(page).getByText('Ice floor', { exact: true }));
	await expect(tooltip).toHaveCount(0);
});

test("the keyboard's focus shows the chosen tile's cut name, until Escape", async ({ page }) => {
	await openDocsPage(page, 'thumbnail-grid');
	const tooltip = page.locator('[data-slot=tooltip-content][data-state=open]');
	await gridOf(page).getByText('Ice floor', { exact: true }).click();
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight');
	await expect(gridOf(page).getByRole('option', { selected: true })).toHaveText(
		'Footsteps on wet gravel'
	);
	await expect(tooltip).toHaveText('Footsteps on wet gravel');
	// The pointer going over the name and away leaves it.
	await pointTo(gridOf(page).getByText('Footsteps on wet gravel', { exact: true }).first());
	await page.mouse.move(0, 0);
	await expect(tooltip).toHaveText('Footsteps on wet gravel');
	await page.keyboard.press('Escape');
	await expect(tooltip).toHaveCount(0);
	await page.keyboard.press('ArrowLeft');
	await page.keyboard.press('ArrowRight');
	await expect(tooltip).toHaveText('Footsteps on wet gravel');
	await page.keyboard.press('ArrowRight');
	await expect(tooltip).toHaveCount(0);
});

test('one Escape closes the tooltip, whoever opened it, and only that', async ({ page }) => {
	await openDocsPage(page, 'thumbnail-grid');
	const tooltip = page.locator('[data-slot=tooltip-content][data-state=open]');
	await page.evaluate(() => {
		window.addEventListener('keydown', ({ key }) => {
			if (key === 'Escape')
				document.body.dataset.escapes = `${document.body.dataset.escapes ?? ''}1`;
		});
	});
	await gridOf(page).getByText('Ice floor', { exact: true }).click();
	// The pointer opens it, then the keyboard chooses its tile.
	await pointTo(gridOf(page).getByText('Footsteps on wet gravel', { exact: true }).first());
	await expect(tooltip).toHaveText('Footsteps on wet gravel');
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight');
	await expect(gridOf(page).getByRole('option', { selected: true })).toHaveText(
		'Footsteps on wet gravel'
	);
	await page.keyboard.press('Escape');
	await expect(tooltip).toHaveCount(0);
	expect(await page.evaluate(() => document.body.dataset.escapes)).toBeUndefined();
	// With no tooltip open, the key is the app's.
	await page.keyboard.press('Escape');
	expect(await page.evaluate(() => document.body.dataset.escapes)).toBe('1');
});

test('Space leaves the grid where it is', async ({ page }) => {
	await openDocsPage(page, 'thumbnail-grid');
	const grid = gridOf(page);
	await grid.focus();
	await page.keyboard.press('ArrowDown');
	const before = await grid.evaluate((element) => element.scrollTop);
	await page.keyboard.press('Space');
	// A scroll starts at the next frame.
	await page.evaluate(
		() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
	);
	expect(await grid.evaluate((element) => element.scrollTop)).toBe(before);
});

test('an item revealed as the grid is mounted is in view', async ({ page }) => {
	await openDocsPage(page, 'thumbnail-grid');
	await page.getByRole('button', { name: 'Open at asset 500' }).click();
	const opened = page.getByRole('listbox', { name: 'Assets opened at one' });
	// The page's own scroll, which reveals nothing inside the grid.
	await opened.scrollIntoViewIfNeeded();
	const grid = await boxOf(opened);
	const revealed = opened.getByRole('option', { selected: true });
	await expect(revealed).toBeInViewport({ ratio: 0.99 });
	const tile = await boxOf(revealed);
	expect(tile.y).toBeGreaterThanOrEqual(grid.y);
	expect(tile.y + tile.height).toBeLessThanOrEqual(grid.y + grid.height + 0.5);
});

test('a list has a line an item, the full width, and moves by lines', async ({ page }) => {
	await openDocsPage(page, 'thumbnail-grid');
	const list = page.getByRole('listbox', { name: 'Assets in a list' });
	await list.scrollIntoViewIfNeeded();
	const lines = list.locator('[data-slot=thumbnail-tile]');
	const [box, first, second] = [
		await boxOf(list),
		await boxOf(lines.nth(0)),
		await boxOf(lines.nth(1))
	];
	expect(first.height).toBeCloseTo(32, 1);
	expect(second.y - first.y).toBeCloseTo(32, 1);
	expect(second.x).toBe(first.x);
	expect(first.width).toBeGreaterThan(box.width - 20);
	const picture = await boxOf(lines.first().locator(':scope > div').first());
	expect([picture.width, picture.height]).toEqual([24, 24]);
	// 1,001 items: the lines in view and two more, at most.
	expect(await lines.count()).toBeLessThanOrEqual(Math.ceil(box.height / 32) + 3);

	await list.focus();
	const chosen = list.getByRole('option', { selected: true });
	const before = Number(await chosen.getAttribute('aria-posinset'));
	await page.keyboard.press('PageDown');
	const linesInView = Math.floor(box.height / 32);
	await expect(chosen).toHaveAttribute('aria-posinset', String(before + linesInView));
	const line = await boxOf(chosen);
	expect(line.y + line.height).toBeLessThanOrEqual(box.y + box.height + 0.5);
});

test('a name cut short in a list shows whole in a tooltip', async ({ page }) => {
	await openDocsPage(page, 'thumbnail-grid');
	const list = page.getByRole('listbox', { name: 'Assets in a list' });
	const name = list.getByText('Footsteps on wet gravel', { exact: true });
	const tooltip = page.locator('[data-slot=tooltip-content][data-state=open]');
	await pointTo(name);
	await expect(tooltip).toHaveCount(0);
	await page.mouse.move(0, 0);
	await list.evaluate((element) => (element.style.width = '160px'));
	await pointTo(name);
	await expect(tooltip).toHaveText('Footsteps on wet gravel');
});

test("a list's lines grow with the text", async ({ page }) => {
	await openDocsPage(page, 'thumbnail-grid');
	await page.evaluate(() => (document.documentElement.style.fontSize = '24px'));
	const list = page.getByRole('listbox', { name: 'Assets in a list' });
	await list.scrollIntoViewIfNeeded();
	const lines = list.locator('[data-slot=thumbnail-tile]');
	await expect(async () => expect((await boxOf(lines.first())).height).toBeCloseTo(48, 1)).toPass();
	expect((await boxOf(lines.nth(1))).y - (await boxOf(lines.first())).y).toBeCloseTo(48, 1);
});

test('the chosen item, revealed as a list takes the place of the grid, is in view', async ({
	page
}) => {
	await openDocsPage(page, 'thumbnail-grid');
	await page.getByRole('button', { name: 'Open at asset 500' }).click();
	const opened = page.getByRole('listbox', { name: 'Assets opened at one' });
	await opened.scrollIntoViewIfNeeded();
	const revealed = opened.getByRole('option', { selected: true });
	for (const name of ['Show as a list', 'Show as a grid']) {
		await page.getByRole('button', { name }).click();
		await expect(revealed).toBeInViewport({ ratio: 0.9 });
		const [tile, grid] = [await boxOf(revealed), await boxOf(opened)];
		expect(tile.y).toBeGreaterThanOrEqual(grid.y - 0.5);
		expect(tile.y + tile.height).toBeLessThanOrEqual(grid.y + grid.height + 0.5);
	}
});

test('several tiles are ringed, and the one the keys are on is outlined', async ({ page }) => {
	await openDocsPage(page, 'thumbnail-grid');
	const several = page.getByRole('listbox', { name: 'Assets to pick' });
	await several.scrollIntoViewIfNeeded();
	const tile = (index: number) => several.locator('[data-slot=thumbnail-tile]').nth(index);
	const styleOf = (index: number, property: string) =>
		tile(index)
			.locator(':scope > div')
			.first()
			.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
	await tile(0).click();
	await tile(2).click({ modifiers: ['ControlOrMeta'] });
	await expect(several.getByRole('option', { selected: true })).toHaveCount(2);
	expect(await styleOf(0, 'box-shadow')).toBe(await styleOf(2, 'box-shadow'));
	expect(await styleOf(1, 'box-shadow')).not.toBe(await styleOf(0, 'box-shadow'));

	await page.keyboard.press('Control+ArrowLeft');
	await expect(tile(1)).toHaveAttribute('aria-selected', 'false');
	expect(await styleOf(1, 'outline-width')).toBe('1px');
	expect(await styleOf(0, 'outline-width')).toBe('0px');
});

test('the grid is ringed for the keyboard, not for a Shift held to click a range', async ({
	page
}) => {
	await openDocsPage(page, 'thumbnail-grid');
	const several = page.getByRole('listbox', { name: 'Assets to pick' });
	await several.scrollIntoViewIfNeeded();
	// A shadow whose lengths are all zero draws nothing.
	const isRinged = () =>
		several.evaluate((element) => /[1-9]\d*px/.test(getComputedStyle(element).boxShadow));
	const tiles = several.getByRole('option');
	await tiles.nth(0).click();
	await tiles.nth(2).click({ modifiers: ['Shift'] });
	await expect(several.getByRole('option', { selected: true })).toHaveCount(3);
	expect(await isRinged()).toBe(false);
	await page.keyboard.press('ArrowRight');
	expect(await isRinged()).toBe(true);
	await tiles.nth(0).click();
	expect(await isRinged()).toBe(false);
	await page.keyboard.press('Shift+Tab');
	await page.keyboard.press('Tab');
	await expect(several).toBeFocused();
	expect(await isRinged()).toBe(true);
});

test('a caption has a line of its own, inside its row', async ({ page }) => {
	await openDocsPage(page, 'thumbnail-grid');
	const several = page.getByRole('listbox', { name: 'Assets to pick' });
	await several.scrollIntoViewIfNeeded();
	const first = several.locator('[data-slot=thumbnail-tile]').first();
	const name = await boxOf(first.locator('[data-slot=thumbnail-name]'));
	const caption = await boxOf(first.getByText('Model', { exact: true }));
	expect(caption.y).toBeGreaterThanOrEqual(name.y + name.height - 0.5);
	const tileBox = await boxOf(first);
	const boxes = await several
		.locator('[data-slot=thumbnail-tile]')
		.evaluateAll((all) => all.map((tile) => tile.getBoundingClientRect().y));
	const nextRow = Math.min(...boxes.filter((y) => y > tileBox.y + 1));
	expect(nextRow - tileBox.y - tileBox.height).toBeCloseTo(10, 0);
});

/**
 * Browser tests of `ThumbnailGrid`, on its docs page: the tiles are square, share the width and stay
 * inside it; only the rows in view are in the page; the arrows move by rows and keep the chosen tile
 * in view, whole; the chosen tile stays rendered once scrolled away; and a name cut short shows whole
 * in a tooltip, under the pointer or for the chosen tile under the keyboard's focus, while one that
 * fits shows none; Space scrolls nothing; and an item revealed as the grid is mounted is in view.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import { boxOf, openDocsPage, pointTo } from '../../../test/browser.js';

const gridOf = (page: Page) => page.getByRole('listbox', { name: 'Assets' });
const tiles = (page: Page) => page.locator('[data-slot=thumbnail-tile]');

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
	const chosen = page.getByRole('option', { selected: true });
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
	await pointTo(page.getByText('Footsteps on wet gravel', { exact: true }));
	await expect(tooltip).toHaveText('Footsteps on wet gravel');
	await pointTo(page.getByText('Ice floor', { exact: true }));
	await expect(tooltip).toHaveCount(0);
});

test("the keyboard's focus shows the chosen tile's cut name, until Escape", async ({ page }) => {
	await openDocsPage(page, 'thumbnail-grid');
	const tooltip = page.locator('[data-slot=tooltip-content][data-state=open]');
	await page.getByText('Ice floor', { exact: true }).click();
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight');
	await expect(page.getByRole('option', { selected: true })).toHaveText('Footsteps on wet gravel');
	await expect(tooltip).toHaveText('Footsteps on wet gravel');
	// The pointer going over the name and away leaves it.
	await pointTo(page.getByText('Footsteps on wet gravel', { exact: true }).first());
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
	await page.getByText('Ice floor', { exact: true }).click();
	// The pointer opens it, then the keyboard chooses its tile.
	await pointTo(page.getByText('Footsteps on wet gravel', { exact: true }).first());
	await expect(tooltip).toHaveText('Footsteps on wet gravel');
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight');
	await expect(page.getByRole('option', { selected: true })).toHaveText('Footsteps on wet gravel');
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

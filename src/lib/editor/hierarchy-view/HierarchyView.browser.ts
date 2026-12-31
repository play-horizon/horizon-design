/**
 * Browser tests of `HierarchyView`, on its docs page with its rows' marks shown: a name too long
 * for its row truncates before the marks, which keep their size and their place at the row's right
 * end, also while the row is selected, hovered and renamed; what a mark positions absolutely is
 * laid out against the whole row; a row is dragged from a mark too, an avatar's picture; a name with
 * marked letters keeps its text and still truncates; the tree scrolls under a drag near its edge, and
 * says where the object went; and an object is revealed under closed branches,
 * or just after it is added.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import { boxOf, contrastOf, openDocsPage, styleOf } from '../../../test/browser.js';

async function openWithMarks(page: Page) {
	await openDocsPage(page, 'hierarchy-view');
	await page.getByText('rowMarks', { exact: true }).click();
	await expect(page.getByRole('switch', { name: 'rowMarks' })).toBeChecked();
}

test("a long name truncates before the marks, at the row's right end", async ({ page }) => {
	await openWithMarks(page);
	const row = page.getByRole('treeitem').filter({ has: page.getByRole('img', { name: 'Locked' }) });
	const lock = row.getByRole('img', { name: 'Locked' });
	const placed = await boxOf(lock);
	const rowBox = await boxOf(row);
	expect(placed.width).toBe(16);
	// The row's right padding is 8 px.
	expect(placed.x + placed.width).toBeCloseTo(rowBox.x + rowBox.width - 8, 1);

	await row.click();
	await expect(row).toHaveAttribute('aria-selected', 'true');
	expect(await boxOf(lock)).toEqual(placed);

	await page.keyboard.press('F2');
	const field = row.getByRole('textbox', { name: 'Name' });
	await expect(field).toBeFocused();
	expect(await boxOf(lock)).toEqual(placed);
	const fieldBox = await boxOf(field);
	// The field takes the room left, up to the 6 px gap before the marks.
	expect(fieldBox.x + fieldBox.width).toBeCloseTo(placed.x - 6, 1);

	const longName = 'Directional light '.repeat(20).trim();
	await field.fill(longName);
	await field.press('Enter');
	const name = row.getByText(longName);
	await expect(name).toBeVisible();
	expect(await name.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
	const nameBox = await boxOf(name);
	expect(nameBox.x + nameBox.width).toBeCloseTo(placed.x - 6, 1);
	expect(await boxOf(lock)).toEqual(placed);
});

test('a row without marks gives its name the whole row', async ({ page }) => {
	await openWithMarks(page);
	const row = page.getByRole('treeitem', { name: 'Mesh' });
	await expect(row.locator('[data-slot=hierarchy-view-row-end]')).toBeHidden();
});

test('what a mark positions absolutely is laid out against the whole row', async ({ page }) => {
	await openWithMarks(page);
	const row = page.getByRole('treeitem', { name: 'Player' });
	const rowBox = await boxOf(row);
	// The docs' outline is 2 px in from each edge of the row.
	expect(await boxOf(row.locator('[data-slot=row-outline]'))).toEqual({
		x: rowBox.x + 2,
		y: rowBox.y + 2,
		width: rowBox.width - 4,
		height: rowBox.height - 4
	});
	await row.getByRole('img', { name: 'Ada Lovelace' }).click();
	await expect(row).toHaveAttribute('aria-selected', 'true');
});

test("a drag from an avatar's picture moves the row's object", async ({ page }) => {
	await openWithMarks(page);
	const player = page.getByRole('treeitem', { name: 'Player' });
	await expect(player).toHaveAttribute('aria-level', '2');
	await player
		.locator('[data-slot=avatar-image]')
		.dragTo(page.getByRole('treeitem', { name: 'Directional Light' }));
	// Dropped on the middle of the light's row: inside it.
	await expect(player).toHaveAttribute('aria-level', '3');
});

test('an object is dragged to a row out of view, and said to be there', async ({ page }) => {
	await openDocsPage(page, 'hierarchy-view');
	await page.getByRole('button', { name: 'Add 20 objects' }).click();
	const last = page.getByRole('treeitem', { name: 'Object 20' });
	await expect(last).toBeInViewport({ ratio: 1 });
	const light = page.getByRole('treeitem', { name: 'Directional Light' });
	await expect(light).not.toBeInViewport();

	await last.hover();
	await page.mouse.down();
	const tree = await boxOf(page.getByRole('tree'));
	// Twice: the first move starts the drag.
	await page.mouse.move(tree.x + 100, tree.y + 100);
	// Further from the edge than where the browser scrolls by itself, and a pixel at a time: a longer
	// move that ends on another element is told as the entering of it alone.
	await page.mouse.move(tree.x + 100, tree.y + 45, { steps: 55 });
	await expect(page.getByRole('treeitem', { name: 'Scene' })).toBeInViewport({ ratio: 1 });
	await light.hover();
	await page.mouse.up();
	await expect(last).toHaveAttribute('aria-level', '3');
	await expect(page.getByText('Object 20 moved into Directional Light, 1 of 1')).toHaveRole(
		'status'
	);
});

test('a name with marked letters keeps its text, and truncates', async ({ page }) => {
	await openDocsPage(page, 'hierarchy-view');
	await page.getByText('markedLetters', { exact: true }).click();
	const camera = page.getByRole('treeitem', { name: 'Camera', exact: true });
	await expect(camera.locator('mark')).toHaveText('me');
	expect(await contrastOf(camera.locator('mark'))).toBeGreaterThanOrEqual(4.5);
	await camera.click();
	await expect(camera).toHaveAttribute('aria-selected', 'true');
	expect(await contrastOf(camera.locator('mark'))).toBeGreaterThanOrEqual(4.5);

	await page.keyboard.press('F2');
	const longName = 'Some camera '.repeat(30).trim();
	await camera.getByRole('textbox').fill(longName);
	await page.keyboard.press('Enter');
	const name = page.getByRole('treeitem', { name: longName }).locator('.truncate');
	expect(await name.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
	expect(await styleOf(name, 'text-overflow')).toBe('ellipsis');
});

test('an object under closed branches is revealed, and the focus stays', async ({ page }) => {
	await openDocsPage(page, 'hierarchy-view');
	const rows = page.getByRole('treeitem');
	await rows.first().click();
	await page.keyboard.press('ArrowLeft');
	await expect(rows).toHaveCount(1);
	const show = page.getByRole('button', { name: 'Show the HUD' });
	await show.click();
	await expect(page.getByRole('treeitem', { name: 'HUD' })).toBeInViewport();
	await expect(show).toBeFocused();
});

test('an object just added is revealed', async ({ page }) => {
	await openDocsPage(page, 'hierarchy-view');
	const add = page.getByRole('button', { name: 'Add 20 objects' });
	for (const last of ['Object 20', 'Object 40']) {
		await add.click();
		await expect(page.getByRole('treeitem', { name: last })).toBeInViewport({ ratio: 1 });
	}
});

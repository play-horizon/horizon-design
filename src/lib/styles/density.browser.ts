/**
 * Browser tests of the touch density (`density.css`): under `data-density="touch"`, every
 * interactive element on each docs page of the general kit and of the editor kit's fields and
 * panels, and in each overlay they open, is a target of at least 48 × 48 CSS px, hit-tested as the
 * browser does (and the measure itself catches a target a neighbour covers); a virtual tree's rows
 * follow the root font size; the control heights are the default ones without the density and the
 * touch density's under it; the density applies to a single control that carries it.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import { navigationGroups } from '../../routes/navigation.js';
import {
	boxOf,
	cardTitled,
	openDocsPage,
	restingBoxOf,
	undersizedTargets,
	useTouchDensity
} from '../../test/browser.js';

/**
 * The pages swept: every page of the general kit, and the pages of the editor kit's fields and
 * panels; the hierarchy, file tree, inspector and docking layout are drawn for the pointer and the
 * keyboard only.
 */
const editorPages = new Set([
	'asset-preview',
	'console-panel',
	'curve-editor',
	'gradient-editor',
	'property-grid',
	'thumbnail-grid',
	'timeline',
	'vector3-input'
]);
const sweptPages = navigationGroups.flatMap((group) =>
	group.items.filter((item) => group.kit === 'general' || editorPages.has(item.id))
);

for (const { id, label } of sweptPages) {
	test(`every target of the ${label} page is 48 × 48 px under the touch density`, async ({
		page
	}) => {
		await openDocsPage(page, id);
		await useTouchDensity(page);
		expect(await undersizedTargets(page.locator('main'))).toEqual([]);
	});
}

/**
 * Each overlay of the general kit: its docs page, how to open its first example, and its content,
 * whose targets are measured once it shows.
 */
const overlays: { id: string; open: (page: Page) => Promise<void>; content: string }[] = [
	...[
		'alert-dialog',
		'dialog',
		'drawer',
		'floating-panel',
		'menu',
		'popover',
		'select',
		'sheet',
		'date-picker'
	].map((id) => ({
		id,
		open: (page: Page) => page.locator(`main [data-slot=${id}-trigger]`).first().click(),
		content: `[data-slot=${id}-content]`
	})),
	{
		id: 'combobox',
		open: (page) => page.locator('main [data-scope=combobox][data-part=trigger]').first().click(),
		content: '[data-slot=combobox-content]'
	},
	{
		id: 'color-picker',
		open: (page) =>
			page.locator('main [data-scope=color-picker][data-part=trigger]').first().click(),
		content: '[data-slot=color-picker-content]'
	},
	{
		id: 'context-menu',
		open: (page) =>
			page.locator('main [data-slot=context-menu-trigger]').first().click({ button: 'right' }),
		content: '[data-slot=context-menu-content]'
	},
	{
		id: 'command-palette',
		open: (page) => page.getByRole('button', { name: 'Open the palette' }).click(),
		content: '[data-slot=command-palette]'
	},
	{
		id: 'tour',
		open: (page) => page.getByRole('button', { name: 'Start the tour' }).first().click(),
		content: '[data-slot=tour-content]'
	},
	{
		id: 'toast',
		open: (page) => page.getByRole('button', { name: 'Show toast', exact: true }).click(),
		content: '[data-slot=toast]'
	}
];

for (const { id, open, content } of overlays) {
	test(`every target of the ${id} overlay is 48 × 48 px under the touch density`, async ({
		page
	}) => {
		await openDocsPage(page, id);
		await useTouchDensity(page);
		await open(page);
		const shown = page.locator(content).first();
		await expect(shown).toBeVisible();
		await restingBoxOf(shown);
		expect(await undersizedTargets(shown)).toEqual([]);
	});
}

test("under the touch density, a virtual tree's rows are 3 rem, as the root font size changes", async ({
	page
}) => {
	await openDocsPage(page, 'virtual-tree');
	// The playground's tree, whose rows are 28 px.
	const row = page.locator('main [role=treeitem]').first();
	expect((await boxOf(row)).height).toBe(28);
	await useTouchDensity(page);
	expect((await boxOf(row)).height).toBe(48);
	// 3 rem at a 32 px root font size, as a TV breakpoint might set it; the tree hears of the new
	// root font size from a resize observer, and lays its rows out again after it.
	await useTouchDensity(page, 32);
	await expect.poll(async () => (await boxOf(row)).height).toBe(96);
});

test('a target whose neighbour covers it with its hit area is undersized', async ({ page }) => {
	await openDocsPage(page, 'button');
	await useTouchDensity(page);
	// Two 16 px buttons with hit areas, 4 px apart: the first spans x 0 to 16, the second 20 to 36,
	// its 48 px hit area 4 to 52, painted over the first's. Of the first's square (x -15 to 31),
	// only the left column (x -15) is the first's own. 32 px apart, the hit areas meet edge to edge.
	await page.evaluate(() => {
		for (const [id, gap] of [
			['close', 4],
			['apart', 32]
		] as const) {
			const row = document.createElement('div');
			row.id = id;
			row.style.cssText = `display: flex; gap: ${gap}px; padding: 24px`;
			for (const name of ['first', 'second']) {
				const button = document.createElement('button');
				button.className = 'hit-area';
				button.ariaLabel = name;
				button.style.cssText = 'width: 16px; height: 16px';
				row.append(button);
			}
			document.querySelector('main')?.prepend(row);
		}
	});
	expect(await undersizedTargets(page.locator('#close'))).toEqual([
		{
			element: '<button> "first"',
			misses: ['centre', 'top', 'top right', 'right', 'bottom right', 'bottom']
		}
	]);
	expect(await undersizedTargets(page.locator('#apart'))).toEqual([]);
});

test('the touch density applies to a single control that carries it', async ({ page }) => {
	await openDocsPage(page, 'button');
	const sizes = cardTitled(page, 'Sizes');
	const small = sizes.getByRole('button', { name: 'Small', exact: true });
	const medium = sizes.getByRole('button', { name: 'Medium' });
	await medium.evaluate((button) => (button.dataset.density = 'touch'));
	expect((await boxOf(medium)).height).toBe(48);
	expect((await boxOf(small)).height).toBe(26);
});

/** The heights of the button docs page's "Sizes" card's buttons, `xs` to `xl`, in CSS pixels. */
async function buttonHeights(page: Page): Promise<number[]> {
	const buttons = await cardTitled(page, 'Sizes').locator('[data-slot=button]').all();
	return Promise.all(buttons.map(async (button) => (await boxOf(button)).height));
}

test('the touch density raises the control heights, which keep theirs without it', async ({
	page
}) => {
	await openDocsPage(page, 'button');
	expect(await buttonHeights(page)).toEqual([22, 26, 30, 40, 52]);
	await useTouchDensity(page);
	expect(await buttonHeights(page)).toEqual([32, 48, 48, 56, 64]);
});

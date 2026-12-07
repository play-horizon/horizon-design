/**
 * Browser tests of the touch densities (`density.css`): under `data-density="touch"`, and under
 * `data-density="tv"` at a raised root font size, as a TV app sets it, every interactive element
 * on each docs page of the general kit and of the editor kit's fields and panels, and in each
 * overlay they open, is a target of at least
 * 48 × 48 CSS px, hit-tested as the browser does (and the measure itself catches a target a
 * neighbour covers); a virtual tree's rows follow the root font size under the touch density, and
 * stay 48 px under the tv density; the control heights are the default ones without a density, the
 * touch density's under it, and under the tv density their text's line height and a tight padding,
 * never below the touch density's in px; the nearest density of an element counts, the element's
 * own included.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import { navigationGroups } from '../../routes/navigation.js';
import {
	boxOf,
	cardTitled,
	openDocsPage,
	restingBoxOf,
	styleOf,
	undersizedTargets,
	useDensity,
	type Density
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
	'timeline',
	'vector3-input'
]);
const sweptPages = navigationGroups.flatMap((group) =>
	group.items.filter((item) => group.kit === 'general' || editorPages.has(item.id))
);

/**
 * Each density the sweeps run under, with the root font size and the window it is measured at:
 * the browser's size in the tests' window for the touch density, and for the tv density 150 % in
 * a 1080p window, as a TV app lays itself out (the same page as the touch density's, scaled), where
 * its 48 px targets are smaller than 3 rem.
 */
const densities: {
	density: Density;
	rootFontSize: number;
	window: { width: number; height: number };
}[] = [
	{ density: 'touch', rootFontSize: 16, window: { width: 1280, height: 900 } },
	{ density: 'tv', rootFontSize: 24, window: { width: 1920, height: 1080 } }
];

for (const { density, rootFontSize, window } of densities) {
	for (const { id, label } of sweptPages) {
		test(`every target of the ${label} page is 48 × 48 px under the ${density} density`, async ({
			page
		}) => {
			await page.setViewportSize(window);
			await openDocsPage(page, id);
			await useDensity(page, density, rootFontSize);
			expect(await undersizedTargets(page.locator('main'))).toEqual([]);
		});
	}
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

for (const { density, rootFontSize, window } of densities) {
	for (const { id, open, content } of overlays) {
		test(`every target of the ${id} overlay is 48 × 48 px under the ${density} density`, async ({
			page
		}) => {
			await page.setViewportSize(window);
			await openDocsPage(page, id);
			await useDensity(page, density, rootFontSize);
			await open(page);
			const shown = page.locator(content).first();
			await expect(shown).toBeVisible();
			await restingBoxOf(shown);
			expect(await undersizedTargets(shown)).toEqual([]);
		});
	}
}

test("a virtual tree's rows are 3 rem under the touch density, 48 px under the tv density", async ({
	page
}) => {
	await openDocsPage(page, 'virtual-tree');
	// The playground's tree, whose rows are 28 px.
	const row = page.locator('main [role=treeitem]').first();
	expect((await boxOf(row)).height).toBe(28);
	await useDensity(page, 'touch');
	expect((await boxOf(row)).height).toBe(48);
	// 3 rem at a 32 px root font size, as a TV breakpoint might set it; the tree hears of the new
	// root font size from a resize observer, and lays its rows out again after it.
	await useDensity(page, 'touch', 32);
	await expect.poll(async () => (await boxOf(row)).height).toBe(96);
	await useDensity(page, 'tv', 32);
	await expect.poll(async () => (await boxOf(row)).height).toBe(48);
});

test('a target whose neighbour covers it with its hit area is undersized', async ({ page }) => {
	await openDocsPage(page, 'button');
	await useDensity(page, 'touch');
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

test('the nearest density counts, a single control included', async ({ page }) => {
	await openDocsPage(page, 'button');
	const medium = cardTitled(page, 'Sizes').getByRole('button', { name: 'Medium' });
	// At a 32 px root font size, an `md` button is 3 rem (96 px) under the touch density, and
	// max(1.625 rem, 48 px), 52 px, under the tv density.
	await useDensity(page, 'touch', 32);
	expect((await boxOf(medium)).height).toBe(96);
	await medium.evaluate((button) => (button.dataset.density = 'tv'));
	expect((await boxOf(medium)).height).toBe(52);
	await useDensity(page, 'tv', 32);
	await medium.evaluate((button) => (button.dataset.density = 'touch'));
	expect((await boxOf(medium)).height).toBe(96);
});

/** The heights of the button docs page's "Sizes" card's buttons, `xs` to `lg`, in CSS pixels. */
async function buttonHeights(page: Page): Promise<number[]> {
	const buttons = await cardTitled(page, 'Sizes').locator('[data-slot=button]').all();
	return Promise.all(buttons.map(async (button) => (await boxOf(button)).height));
}

test('the touch density raises the control heights, which keep theirs without it', async ({
	page
}) => {
	await openDocsPage(page, 'button');
	expect(await buttonHeights(page)).toEqual([22, 26, 30, 40]);
	await useDensity(page, 'touch');
	expect(await buttonHeights(page)).toEqual([32, 48, 48, 56]);
});

/**
 * The tv density's control heights, `xs` to `lg`, at each root font size: max(1.25 rem, 32 px),
 * max(1.5 rem, 48 px), max(1.625 rem, 48 px) and max(2 rem, 56 px). At 16 and 24 px the px floors
 * win; at 32 px, 40, 48, 52 and 64 px; at 40 px, 50, 60, 65 and 80 px.
 */
const tvHeights: { rootFontSize: number; heights: number[] }[] = [
	{ rootFontSize: 16, heights: [32, 48, 48, 56] },
	{ rootFontSize: 24, heights: [32, 48, 48, 56] },
	{ rootFontSize: 32, heights: [40, 48, 52, 64] },
	{ rootFontSize: 40, heights: [50, 60, 65, 80] }
];

test('under the tv density, a button grows with its text, a tight padding around it, from 48 px', async ({
	page
}) => {
	await openDocsPage(page, 'button');
	const medium = cardTitled(page, 'Sizes').getByRole('button', { name: 'Medium' });
	for (const { rootFontSize, heights } of tvHeights) {
		await useDensity(page, 'tv', rootFontSize);
		expect(await buttonHeights(page), `${rootFontSize} px`).toEqual(heights);
	}
	// At 40 px, `md`'s text is 31.25 px (`text-sm`, 0.78125 rem), its line 45.3125 px (1.45): the
	// padding is 9.84375 px each way, where the touch density's 3 rem (120 px) would leave 37.
	expect(await styleOf(medium, 'font-size')).toBe('31.25px');
	await useDensity(page, 'touch', 40);
	expect((await boxOf(medium)).height).toBe(120);
});

test('under the tv density, an icon button is a square of the control height', async ({ page }) => {
	await openDocsPage(page, 'icon-button');
	const buttons = await cardTitled(page, 'Sizes').getByRole('button').all();
	for (const { rootFontSize, heights } of tvHeights) {
		await useDensity(page, 'tv', rootFontSize);
		const boxes = await Promise.all(buttons.map((button) => boxOf(button)));
		expect(
			boxes.map((box) => box.height),
			`${rootFontSize} px`
		).toEqual(heights);
		expect(
			boxes.map((box) => box.width),
			`${rootFontSize} px`
		).toEqual(heights);
	}
});

test('under the tv density, a link styled by buttonVariants is a control high', async ({
	page
}) => {
	await openDocsPage(page, 'button');
	const link = cardTitled(page, 'States and links').getByRole('link', { name: 'A link' });
	// An `sm` button: max(1.5 rem, 48 px).
	await useDensity(page, 'tv', 24);
	expect((await boxOf(link)).height).toBe(48);
	await useDensity(page, 'tv', 40);
	expect((await boxOf(link)).height).toBe(60);
});

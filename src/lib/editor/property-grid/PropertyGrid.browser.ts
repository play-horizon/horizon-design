/**
 * Browser tests of `PropertyGrid`, on its docs page, in both themes: every line is at least a small
 * control high (26 px), 48 px under the touch density; the labels and the values share two
 * columns, a nested field's label indented by 0.75 rem; a colour's field is as high as a number's;
 * the labels keep 4.5:1; a field's tooltip shows its description under the pointer, after the
 * label when it is cut short, kept as the tooltip closes, and while its editor holds the keyboard's
 * focus, which draws the field ring; a committed change reaches the app with its path; a row's marks sit at its right end, can outline it with the rows nested under it,
 * and leave the other rows as they are; and removing the row that holds the focus gives it to the
 * next one, with no error.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import {
	boxOf,
	contrastOf,
	focusRingOf,
	openDocsPage,
	pointTo,
	useTouchDensity,
	type Theme
} from '../../../test/browser.js';

/** The line (the label and the editor) of the field labelled `label`, in `component`'s grid. */
function line(page: Page, component: string, label: string) {
	return page
		.locator('section', { has: page.getByRole('heading', { name: component, exact: true }) })
		.locator('[data-slot=property-line]', {
			has: page.locator('[data-slot=property-label]', { hasText: new RegExp(`^${label}$`) })
		});
}

/** The tooltip on screen. */
function openTooltip(page: Page) {
	return page.locator('[data-slot=tooltip-content][data-state=open]');
}

for (const theme of ['dark', 'light'] as Theme[]) {
	test(`every line is a control high, 48 px under the touch density (${theme})`, async ({
		page
	}) => {
		await openDocsPage(page, 'property-grid', theme);
		const lines = page.locator('[data-slot=property-line]');
		const count = await lines.count();
		expect(count).toBeGreaterThan(20);
		for (const line of await lines.all()) {
			expect((await boxOf(line)).height).toBeGreaterThanOrEqual(26);
		}
		await useTouchDensity(page);
		for (const line of await lines.all()) {
			expect((await boxOf(line)).height).toBeGreaterThanOrEqual(48);
		}
	});

	test(`the labels keep 4.5:1 (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'property-grid', theme);
		for (const label of await page.locator('[data-slot=property-label]').all()) {
			expect(await contrastOf(label)).toBeGreaterThanOrEqual(4.5);
		}
	});
}

test('labels and values share two columns, a nested label indented one step', async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const shape = await boxOf(line(page, 'Body', 'Shape').locator('[data-slot=property-label]'));
	const halfExtents = await boxOf(
		line(page, 'Body', 'Half extents').locator('[data-slot=property-label]')
	);
	// 0.75 rem, at the default 16 px root font size.
	expect(halfExtents.x - shape.x).toBe(12);
	const mass = await boxOf(line(page, 'Body', 'Mass').locator('[data-field-frame]'));
	const motion = await boxOf(line(page, 'Body', 'Motion').getByRole('combobox'));
	expect(mass.x).toBe(motion.x);
	expect(mass.width).toBe(motion.width);
});

test("a colour's field and button are as high as a number's field", async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const intensity = await boxOf(line(page, 'Lamp', 'Intensity').locator('[data-field-frame]'));
	expect(intensity.height).toBe(26);
	const colour = line(page, 'Lamp', 'Colour');
	for (const part of ['[data-slot=color-picker-hex]', '[data-part=trigger]']) {
		expect((await boxOf(colour.locator(part))).height).toBe(26);
	}
});

test('removing the row that holds the focus raises no error', async ({ page }) => {
	const errors: Error[] = [];
	page.on('pageerror', (error) => errors.push(error));
	await openDocsPage(page, 'property-grid');
	const remove = page.getByRole('button', { name: /^Remove \d from Tags$/ });
	const count = await remove.count();
	expect(count).toBeGreaterThan(1);
	await remove.last().focus();
	await page.keyboard.press('Enter');
	await expect(remove).toHaveCount(count - 1);
	await expect(remove.last()).toBeFocused();
	expect(errors).toEqual([]);
});

test("a field's tooltip shows its description under the pointer", async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	await pointTo(line(page, 'Lamp', 'Intensity').locator('[data-slot=property-label]'));
	const tooltip = openTooltip(page);
	await expect(tooltip).toHaveText('How bright the lamp is. Scripts can change it.');
	await expect(tooltip).toBeInViewport();
});

test('the tooltip of a label cut short starts with the label', async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const label = line(page, 'Spawner', 'Most copies').locator('[data-slot=property-label]');
	// Two fifths of 140 px, less the mark beside it, hold "Most copies" in no font.
	await page
		.locator('[data-slot=property-grid]')
		.last()
		.evaluate((element) => (element.style.width = '140px'));
	await pointTo(label);
	const tooltip = openTooltip(page);
	await expect(tooltip).toHaveText(/^Most copies /);
	// It keeps the label as it fades out, held here at its start.
	await page.addStyleTag({
		content: '[data-slot=tooltip-content] { animation-duration: 1000s !important; }'
	});
	await page.mouse.move(0, 0);
	const closing = page.locator('[data-slot=tooltip-content][data-state=closed]');
	await expect(closing).toHaveText(/^Most copies /);
});

test("the keyboard's focus on an editor shows the tooltip and the field ring", async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const name = line(page, 'Spawner', 'Name').getByRole('textbox', { name: 'Name' });
	const most = line(page, 'Spawner', 'Most copies').getByRole('spinbutton');
	await most.focus();
	await page.keyboard.press('Shift+Tab');
	await expect(name).toBeFocused();
	await expect(openTooltip(page)).toHaveText(
		'The name shown in the hierarchy. Scripts can change it.'
	);
	await expect(openTooltip(page)).toBeInViewport();
	const frame = line(page, 'Spawner', 'Name').locator('[data-field-frame]');
	await expect.poll(() => focusRingOf(frame)).toBe('field');
});

test('a committed change reaches the app with its path', async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const mass = line(page, 'Body', 'Mass').getByRole('spinbutton');
	await mass.fill('4');
	await mass.press('Enter');
	await expect(page.locator('[data-slot=property-grid-change]')).toHaveText('Body.mass = 4');
	await line(page, 'Body', 'Layers').getByRole('button', { name: 'Layer 2', exact: true }).click();
	await expect(page.locator('[data-slot=property-grid-change]')).toHaveText('Body.layers = 7');
});

test("a row's marks sit at its right end, can outline it, and leave the other rows", async ({
	page
}) => {
	await openDocsPage(page, 'property-grid');
	const mass = line(page, 'Body', 'Mass').locator('[data-field-frame]');
	const motion = line(page, 'Body', 'Motion').getByRole('combobox');
	const massBefore = await boxOf(mass);
	const motionBefore = await boxOf(motion);
	await page.getByText('rowMarks', { exact: true }).click();
	const lock = line(page, 'Body', 'Mass').getByRole('img', { name: 'Locked' });
	await expect(lock).toBeVisible();
	const lockBox = await boxOf(lock);
	expect(lockBox.width).toBe(16);
	expect(lockBox.x + lockBox.width).toBeCloseTo(massBefore.x + massBefore.width, 1);
	// The field leaves room for the 16 px lock and a 6 px gap.
	expect((await boxOf(mass)).width).toBeCloseTo(massBefore.width - 22, 1);
	const motionAfter = await boxOf(motion);
	expect([motionAfter.x, motionAfter.width]).toEqual([motionBefore.x, motionBefore.width]);

	// Shape's row holds the row of its variant's field; the docs' outline is 2 px out of it.
	const shape = page.locator('[data-slot=property-row][data-path=shape]');
	const shapeBox = await boxOf(shape);
	const nestedBox = await boxOf(shape.locator('[data-slot=property-row]'));
	expect(shapeBox.y + shapeBox.height).toBeCloseTo(nestedBox.y + nestedBox.height, 1);
	expect(await boxOf(shape.locator('[data-slot=row-outline]'))).toEqual({
		x: shapeBox.x - 2,
		y: shapeBox.y - 2,
		width: shapeBox.width + 4,
		height: shapeBox.height + 4
	});
});

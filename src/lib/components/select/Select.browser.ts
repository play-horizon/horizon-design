/**
 * Browser tests of `Select`, on its docs page: the field is drawn with the field recipe, 26, 30 and
 * 40 px high at `sm`, `md` and `lg`; long text stays on one line in the field, without widening
 * what holds the field, and clear of the check mark in the list, the list stays within the
 * viewport, scrolls and grows from the field, a chosen option is tinted beside its check, the
 * chevron has the muted text colour, the label sits 6 px above the field with its normal line
 * height, and an option picked with the mouse gives the focus back to the field without a focus
 * ring (with one from the keyboard); and what ends an option's row (`itemEnd`) sits at its end, clear
 * of the check.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf, restingBoxOf } from '../../../test/browser.js';
import { expectFieldRecipe } from '../../../test/field.js';
import { tokenColour } from '../../../test/token.js';

/**
 * Waits for the open `list` to show and rest: Ark moves the focus into it, and listens for a press
 * outside it, a frame or a timer after it shows, so a key or a click sent at once could miss it.
 */
async function expectListShown(list: Locator): Promise<void> {
	await expect(list).toBeVisible();
	await restingBoxOf(list);
}

test('the field recipe, at every size', async ({ page }) => {
	await openDocsPage(page, 'select');
	const triggers = cardTitled(page, 'Sizes').locator('[data-slot=select-trigger]');
	for (const [index, height] of [26, 30, 40].entries()) {
		const trigger = triggers.nth(index);
		expect((await boxOf(trigger)).height).toBe(height);
		await expectFieldRecipe(trigger);
	}
});

test('a chosen option is tinted beside its check, the highlighted one filled', async ({ page }) => {
	await openDocsPage(page, 'select');
	await cardTitled(page, 'Values').locator('[data-slot=select-trigger]').nth(1).click();
	const list = page.getByRole('listbox');
	await expect(list).toBeVisible();
	const chosen = list.getByRole('option', { name: 'Racing' });
	const tint = await tokenColour(page, '--primary-subtle');
	expect(await styleOf(chosen, 'background-image')).toBe(
		`linear-gradient(to right, ${tint} 0%, ${tint} 100%)`
	);
	await expect(chosen.locator('[data-part=item-indicator]')).toBeVisible();

	const other = list.getByRole('option', { name: 'Simulator' });
	await other.hover();
	await expect(other).toHaveAttribute('data-highlighted');
	expect(await styleOf(other, 'background-color')).toBe(await tokenColour(page, '--hover'));
	expect(await styleOf(other, 'background-image')).toBe('none');
});

test('a long placeholder or value stays on one line, cut short', async ({ page }) => {
	await openDocsPage(page, 'select');
	const triggers = cardTitled(page, 'Long text').locator('[data-slot=select-trigger]');
	for (const index of [0, 1]) {
		const trigger = triggers.nth(index);
		// `h-control-md`: 1.875rem.
		expect((await boxOf(trigger)).height).toBe(30);
		const text = trigger.locator('[data-part=value-text]');
		const [scrollWidth, clientWidth] = await text.evaluate((element) => [
			element.scrollWidth,
			element.clientWidth
		]);
		expect(scrollWidth).toBeGreaterThan(clientWidth);
		expect(await styleOf(text, 'text-overflow')).toBe('ellipsis');
	}
});

test('a long placeholder or value leaves the field as wide as its column, on a phone', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openDocsPage(page, 'select');
	const roots = cardTitled(page, 'Long text').locator('[data-scope=select][data-part=root]');
	for (const index of [0, 1]) {
		const root = roots.nth(index);
		const column = await root.evaluate((element) => element.parentElement?.clientWidth);
		expect((await boxOf(root)).width).toBe(column);
	}
	const main = page.locator('main#main-content');
	expect(await main.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
});

test('a long option stays clear of its check mark, in a list at most 28rem wide', async ({
	page
}) => {
	await openDocsPage(page, 'select');
	await cardTitled(page, 'Long text').locator('[data-slot=select-trigger]').nth(1).click();
	const content = page.locator('[data-slot=select-content]').filter({ visible: true });
	expect((await restingBoxOf(content)).width).toBeLessThanOrEqual(448);
	const chosen = content.locator('[data-slot=select-item][data-state=checked]');
	const text = await boxOf(chosen.locator('[data-part=item-text]'));
	const indicator = await boxOf(chosen.locator('[data-part=item-indicator]'));
	expect(text.x + text.width).toBeLessThanOrEqual(indicator.x);
});

test('the list stays within a short viewport and scrolls', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 260 });
	await openDocsPage(page, 'select');
	const trigger = cardTitled(page, 'Values').locator('[data-slot=select-trigger]').first();
	await trigger.scrollIntoViewIfNeeded();
	await trigger.click();
	const content = page.locator('[data-slot=select-content]').filter({ visible: true });
	const box = await restingBoxOf(content);
	expect(box.y).toBeGreaterThanOrEqual(0);
	expect(box.y + box.height).toBeLessThanOrEqual(260);
	const [scrollHeight, clientHeight] = await content.evaluate((element) => [
		element.scrollHeight,
		element.clientHeight
	]);
	expect(scrollHeight).toBeGreaterThan(clientHeight);
	await content.evaluate((element) => element.scrollTo({ top: 0 }));
	await expect(content.locator('[data-slot=select-item]').first()).toBeInViewport();
});

test('the chevron has the muted text colour, at full opacity', async ({ page }) => {
	await openDocsPage(page, 'select');
	const chevron = cardTitled(page, 'Values').locator('[data-part=indicator] svg').nth(1);
	expect(await styleOf(chevron, 'color')).toBe(await tokenColour(page, '--muted'));
	expect(await styleOf(chevron, 'opacity')).toBe('1');
});

test('the label keeps its line height and sits 6 px above the field', async ({ page }) => {
	await openDocsPage(page, 'select');
	const field = cardTitled(page, 'Values').locator('[data-slot=select-trigger]').first();
	const label = cardTitled(page, 'Values').locator('[data-slot=select-label]').first();
	const labelBox = await boxOf(label);
	// `text-sm`: 12.5 px at a line height of 1.45.
	expect(labelBox.height).toBeCloseTo(18.125, 1);
	expect((await boxOf(field)).y - (labelBox.y + labelBox.height)).toBeCloseTo(6, 1);
});

/** The playground's field button. */
function field(page: Page): Locator {
	return page.locator('[data-slot=select-trigger]').first();
}

/** Whether `locator` has the focus, and whether it shows the focus ring. */
function focusOf(locator: Locator): Promise<{ focused: boolean; ring: boolean }> {
	return locator.evaluate((element) => ({
		focused: document.activeElement === element,
		ring: element.matches(':focus-visible')
	}));
}

test('an option picked with the mouse leaves no ring on the field', async ({ page }) => {
	await openDocsPage(page, 'select');
	const list = page.getByRole('listbox');
	// Closed with Escape first, the field has the focus with its ring when the mouse opens it.
	await field(page).click();
	await expectListShown(list);
	await page.keyboard.press('Escape');
	await expect(list).toBeHidden();
	await field(page).click();
	await expectListShown(list);
	await list.getByRole('option', { name: 'Racing' }).click();
	await expect(list).toBeHidden();
	await expect.poll(() => focusOf(field(page))).toEqual({ focused: true, ring: false });
});

test('an option picked with the keyboard leaves the ring on the field', async ({ page }) => {
	await openDocsPage(page, 'select');
	await field(page).click();
	const list = page.getByRole('listbox');
	await expectListShown(list);
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('Enter');
	await expect(list).toBeHidden();
	await expect.poll(() => focusOf(field(page))).toEqual({ focused: true, ring: true });
});

test('the list grows from the field', async ({ page }) => {
	await openDocsPage(page, 'select');
	const field = cardTitled(page, 'Values').locator('[data-slot=select-trigger]').first();
	await field.click();
	const content = page.locator('[data-slot=select-content]').filter({ visible: true });
	// It grows from the middle of the field's edge next to it: its bottom edge when the list is
	// below, its top edge when the list is flipped above.
	const box = await restingBoxOf(content);
	const fieldBox = await boxOf(field);
	const [originX, originY] = (await styleOf(content, 'transform-origin'))
		.split(' ')
		.map(parseFloat);
	expect(originX).toBeCloseTo(fieldBox.x + fieldBox.width / 2 - box.x, 0);
	const above = (await content.getAttribute('data-placement'))?.startsWith('top');
	expect(originY).toBeCloseTo((above ? fieldBox.y : fieldBox.y + fieldBox.height) - box.y, 0);
});

test("what ends an option's row sits before the check's room", async ({ page }) => {
	await openDocsPage(page, 'select');
	const trigger = cardTitled(page, 'At the end of an option').locator('[data-slot=select-trigger]');
	await trigger.click();
	const list = page.getByRole('listbox');
	await expectListShown(list);
	const racing = list.getByRole('option', { name: 'Racing', exact: true });
	const option = await boxOf(racing);
	const end = await boxOf(racing.locator('[data-slot=select-item-end]'));
	// The check's room is the row's 32 px right padding.
	expect(end.x + end.width).toBeCloseTo(option.x + option.width - 32, 1);
	const check = await boxOf(racing.locator('[data-part=item-indicator]'));
	expect(end.x + end.width).toBeLessThanOrEqual(check.x);
	const text = await boxOf(racing.locator('[data-part=item-text]'));
	expect(text.x + text.width).toBeLessThanOrEqual(end.x);
	const plain = list.getByRole('option', { name: 'Roleplay', exact: true });
	await expect(plain.locator('[data-slot=select-item-end]')).toBeHidden();
	await expect(trigger).toHaveText('Racing');
});

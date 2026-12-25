/**
 * Browser tests of `InspectorPanel`, on its docs page: long titles and subtitles are cut with an
 * ellipsis and never push the remove button and the handle out of the row, every header is 28 px
 * high with or without a subtitle, a title's descenders aren't clipped, the header's keyboard
 * focus ring is drawn inside it (none after a mouse click), and inside the panel once the keyboard
 * removed its last card, the subtitles of removable and unremovable cards end on one line, a remove
 * button is 24 px, a drag handle shows its tooltip under the pointer, and a header whose title or
 * subtitle is cut shows both whole in one, under the pointer and on keyboard focus, which stays open
 * as the app replaces the cards, and follows a font that loads.
 * @module
 */
import { expect, test, type Locator } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	focusRingOf,
	openDocsPage,
	styleOf,
	pointTo
} from '../../../test/browser.js';

/** The headers of the panel under `scope`. */
function headersOf(scope: Locator): Locator {
	return scope.locator('[data-slot=inspector-panel-card] button[aria-expanded]');
}

test('long titles and subtitles are cut, keeping the buttons in the row', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const card = cardTitled(page, 'Long titles and subtitles');
	const viewport = card.locator('[data-slot=scroll-area-viewport]');
	const column = await boxOf(viewport);
	const rows = card.locator('[data-slot=inspector-panel-card]');
	await expect(rows).toHaveCount(3);
	for (const row of await rows.all()) {
		const header = await boxOf(row.locator('button[aria-expanded]'));
		const remove = await boxOf(row.getByRole('button', { name: /^Remove / }));
		const handle = await boxOf(row.locator('[data-slot=inspector-panel-handle]'));
		expect(remove.x).toBeGreaterThanOrEqual(header.x + header.width);
		expect(handle.x + handle.width).toBeLessThanOrEqual(column.x + column.width);
	}
	// Both long subtitles take half their header at most, and are cut.
	const subtitles = rows.locator('button[aria-expanded] > span + span');
	await expect(subtitles).toHaveCount(2);
	for (const subtitle of await subtitles.all()) {
		const header = await boxOf(subtitle.locator('xpath=..'));
		expect((await boxOf(subtitle)).width).toBeLessThanOrEqual(header.width / 2);
		expect(await subtitle.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(
			true
		);
	}
	// The panel never grows wider than its column: nothing scrolls sideways.
	expect(await viewport.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
});

test('every header is 28 px high, with or without a subtitle', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const headers = headersOf(page.locator('[data-slot=inspector-panel]').first());
	await expect(headers).toHaveCount(4);
	for (const header of await headers.all()) expect((await boxOf(header)).height).toBe(28);
});

test("a title's glyphs, descenders included, lie inside its box", async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const title = page.getByText('Rigidbody', { exact: true });
	const box = await boxOf(title);
	const glyphs = await title.evaluate((element) => {
		const range = document.createRange();
		range.selectNodeContents(element);
		const { top, bottom } = range.getBoundingClientRect();
		return { top, bottom };
	});
	expect(glyphs.top).toBeGreaterThanOrEqual(box.y);
	expect(glyphs.bottom).toBeLessThanOrEqual(box.y + box.height);
});

test('the keyboard focus ring is inside the header, and a click draws none', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const header = headersOf(page.locator('[data-slot=inspector-panel]').first()).first();
	await header.click();
	expect(await styleOf(header, 'box-shadow')).toBe('none');
	expect(await styleOf(header, 'outline-style')).toBe('none');

	await header.press('ArrowDown');
	const next = headersOf(page.locator('[data-slot=inspector-panel]').first()).nth(1);
	await expect(next).toBeFocused();
	expect(await styleOf(next, 'box-shadow')).toContain('0px 0px 0px 2px inset');
	expect(await styleOf(next, 'outline-style')).toBe('none');
});

test('a panel emptied from the keyboard draws the focus ring', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const panel = page.locator('[data-slot=inspector-panel]').last();
	for (const title of ['Third Person Character Controller', 'Audio Source', 'Box Collider']) {
		await panel.getByRole('button', { name: `Remove ${title}` }).press('Enter');
		await expect(panel.getByRole('button', { name: title })).toHaveCount(0);
	}
	await expect(panel).toBeFocused();
	expect(await focusRingOf(panel)).toBe('row');
	// A ring inside the box needs one: a header's height.
	expect((await boxOf(panel)).height).toBe(28);
});

test('the subtitles of removable and unremovable cards end on one line', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const panel = page.locator('[data-slot=playground] [data-slot=inspector-panel]');
	// Transform (unremovable), Mesh Renderer and Rigidbody have subtitles; Box Collider has none.
	const subtitles = panel.locator('button[aria-expanded] > span + span');
	await expect(subtitles).toHaveCount(3);
	const ends = [];
	for (const subtitle of await subtitles.all()) {
		const box = await boxOf(subtitle);
		ends.push(box.x + box.width);
	}
	expect(ends[1]).toBe(ends[0]);
	expect(ends[2]).toBe(ends[0]);
});

test('a remove button is a 24 px square, its place too', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const panel = page.locator('[data-slot=playground] [data-slot=inspector-panel]');
	for (const part of [
		panel.getByRole('button', { name: /^Remove / }).first(),
		panel.locator('[data-slot=inspector-panel-remove-placeholder]').first()
	]) {
		const box = await boxOf(part);
		expect(box.width).toBe(24);
		expect(box.height).toBe(24);
	}
});

test('a drag handle shows its tooltip under the pointer', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const handle = page.locator('[data-slot=playground] [data-slot=inspector-panel-handle]').first();
	await pointTo(handle);
	await expect(page.getByRole('tooltip', { name: 'Drag to reorder' })).toBeVisible();
});

test('a header whose text is cut shows it whole in a tooltip, under the pointer', async ({
	page
}) => {
	await openDocsPage(page, 'inspector-panel');
	const panel = page.locator('[data-slot=inspector-panel]').last();
	const tooltip = page.locator('[data-slot=tooltip-content][data-state=open]');
	const controller = panel.getByRole('button', { name: /^Third Person Character Controller/ });
	await pointTo(controller);
	await expect(tooltip).toContainText('Third Person Character Controller');
	await expect(tooltip).toBeInViewport();
	// The description it gives the header is the tooltip's.
	await expect(controller).toHaveAttribute('aria-describedby', /./);

	// The box collider's title fits: the tooltip of the header above closes, and none opens.
	await pointTo(panel.getByRole('button', { name: /^Box Collider/ }));
	await expect(controller).not.toHaveAttribute('aria-describedby');
	await expect(tooltip).toHaveCount(0);
});

test("a cut header's tooltip stays open, with the new text, as the cards are replaced", async ({
	page
}) => {
	await openDocsPage(page, 'inspector-panel');
	const panel = page.locator('[data-slot=inspector-panel]').last();
	const tooltip = page.locator('[data-slot=tooltip-content][data-state=open]');
	await pointTo(panel.getByRole('button', { name: /^Third Person Character Controller/ }));
	await expect(tooltip).toContainText('height 2 m');
	// Pressed with no pointer, which stays on the header.
	await page
		.getByRole('button', { name: 'Make the character smaller' })
		.evaluate((button: HTMLElement) => button.click());
	await expect(tooltip).toContainText('height 1.8 m');
});

test('a header whose text a font that loads makes too long gets its tooltip', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const header = page
		.locator('[data-slot=inspector-panel]')
		.last()
		.getByRole('button', { name: /^Box Collider/ });
	// Wider letters, as another font's, leave the element's width as it is.
	await header.evaluate((element) => {
		element.style.letterSpacing = '2rem';
		document.fonts.dispatchEvent(new Event('loadingdone'));
	});
	await pointTo(header);
	await expect(page.locator('[data-slot=tooltip-content][data-state=open]')).toContainText(
		'Box Collider'
	);
});

test('a header whose text is cut shows its tooltip on keyboard focus', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const panel = page.locator('[data-slot=inspector-panel]').last();
	const tooltip = page.locator('[data-slot=tooltip-content][data-state=open]');
	const headers = headersOf(panel);
	await headers.last().focus();
	await page.keyboard.press('Home');
	await expect(headers.first()).toBeFocused();
	await expect(tooltip).toContainText('Third Person Character Controller');
	await page.keyboard.press('End');
	await expect(tooltip).toHaveCount(0);
	// Wide enough for its texts, the same header has no tooltip.
	await panel.evaluate((element) => (element.style.width = '1000px'));
	await page.keyboard.press('Home');
	await expect(headers.first()).toBeFocused();
	await expect(tooltip).toHaveCount(0);
});

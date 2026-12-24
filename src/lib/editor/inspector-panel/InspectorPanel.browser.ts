/**
 * Browser tests of `InspectorPanel`, on its docs page: long titles and subtitles are cut with an
 * ellipsis and never push the remove button and the handle out of the row, every header is 28 px
 * high with or without a subtitle, a title's descenders aren't clipped, the header's keyboard
 * focus ring is drawn inside it (none after a mouse click), and inside the panel once the keyboard
 * removed its last card, the subtitles of removable and unremovable cards end on one line, a remove
 * button is 24 px, and a drag handle shows its tooltip under the pointer.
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

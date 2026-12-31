/**
 * Browser tests of `InspectorPanel`, on its docs page: long titles and subtitles are cut with an
 * ellipsis and never push the menu's button and the handle out of the row, every header is 32 px
 * high with or without a subtitle, a title's descenders aren't clipped, the header's keyboard
 * focus ring is drawn inside it (none after a mouse click), and inside the panel once the keyboard
 * removed its last card, an open section's arrow shows on its header alone and a closed one's always,
 * and turns as the section opens and closes, a dimmed card's values and the accent of its controls
 * are as grey as their labels, at 4.5:1, a card's menu button is 24 px, shown with
 * the pointer or the keyboard on its header, a drag handle shows its tooltip under the pointer, and a header whose title or
 * subtitle is cut shows both whole in one, under the pointer and on keyboard focus, which stays open
 * as the app replaces the cards, and follows a font that loads. What scrolls the panel does so under a
 * card's drag near its edge, and a card moves from its menu, whose button keeps the focus.
 * @module
 */
import { expect, test, type Locator } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	contrastOf,
	focusRingOf,
	openDocsPage,
	pointTo,
	styleOf,
	type Theme
} from '../../../test/browser.js';

/** The headers of the panel under `scope`. */
function headersOf(scope: Locator): Locator {
	return scope.locator('[data-slot=inspector-panel-header]');
}

test('long titles and subtitles are cut, keeping the buttons in the row', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const card = cardTitled(page, 'Long titles and subtitles');
	const viewport = card.locator('[data-slot=scroll-area-viewport]');
	const column = await boxOf(viewport);
	const rows = card.locator('[data-slot=inspector-panel-card]');
	await expect(rows).toHaveCount(3);
	for (const row of await rows.all()) {
		const header = await boxOf(row.locator('[data-slot=inspector-panel-header]'));
		const menu = await boxOf(row.getByRole('button', { name: /^Actions of / }));
		const handle = await boxOf(row.locator('[data-slot=inspector-panel-handle]'));
		expect(menu.x).toBeGreaterThanOrEqual(header.x + header.width);
		expect(handle.x + handle.width).toBeLessThanOrEqual(column.x + column.width);
	}
	// Both long subtitles take half their header at most, and are cut.
	const subtitles = rows.locator('[data-slot=inspector-panel-header] > span + span');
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

test('every header is 32 px high, with or without a subtitle', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const headers = headersOf(page.locator('[data-slot=inspector-panel]').first());
	await expect(headers).toHaveCount(4);
	for (const header of await headers.all()) expect((await boxOf(header)).height).toBe(32);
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
		await panel.getByRole('button', { name: `Actions of ${title}` }).press('Enter');
		const removes = page.getByRole('menuitem', { name: `Remove ${title}` });
		// The menu highlights an item once it is placed; a key before that does nothing.
		await expect(page.locator('[role=menuitem][data-highlighted]')).toBeVisible();
		await page.keyboard.press('End');
		await expect(removes).toHaveAttribute('data-highlighted');
		await removes.press('Enter');
		await expect(panel.getByRole('button', { name: title, exact: true })).toHaveCount(0);
	}
	await expect(panel).toBeFocused();
	expect(await focusRingOf(panel)).toBe('row');
	// A ring inside the box needs one: a header's height.
	expect((await boxOf(panel)).height).toBe(32);
});

test("a card's menu button is a 24 px square", async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const panel = page.locator('[data-slot=playground] [data-slot=inspector-panel]');
	const box = await boxOf(panel.getByRole('button', { name: /^Actions of / }).first());
	expect(box.width).toBe(24);
	expect(box.height).toBe(24);
});

test("a card's menu button shows with the pointer or the keyboard on its header", async ({
	page
}) => {
	await openDocsPage(page, 'inspector-panel');
	const panel = page.locator('[data-slot=playground] [data-slot=inspector-panel]');
	const menu = panel.getByRole('button', { name: 'Actions of Rigidbody' });
	await expect(menu).toHaveCSS('opacity', '0');
	await pointTo(panel.getByRole('button', { name: /^Rigidbody/ }));
	await expect(menu).toHaveCSS('opacity', '1');
	await page.mouse.move(0, 0);
	await expect(menu).toHaveCSS('opacity', '0');
	await panel.getByRole('button', { name: /^Mesh Renderer/ }).press('End');
	await expect(menu).toHaveCSS('opacity', '1');
	// It stays while its menu is open, wherever the focus is.
	await menu.press('Enter');
	await expect(page.getByRole('menuitem', { name: 'Remove Rigidbody' })).toBeVisible();
	await expect(menu).toHaveCSS('opacity', '1');
});

test("an open section's arrow shows on its header alone, a closed one's always", async ({
	page
}) => {
	await openDocsPage(page, 'inspector-panel');
	const panel = page.locator('[data-slot=playground] [data-slot=inspector-panel]');
	const arrowOf = (name: RegExp) => panel.getByRole('button', { name }).locator('svg');
	await expect(arrowOf(/^Transform/)).toHaveCSS('opacity', '0');
	await expect(arrowOf(/^Mesh Renderer/)).toHaveCSS('opacity', '1');
	const transform = panel.getByRole('button', { name: /^Transform/ });
	await pointTo(transform);
	await expect(arrowOf(/^Transform/)).toHaveCSS('opacity', '1');
	// A click leaves the focus on the header, which isn't the keyboard's.
	await transform.click();
	await transform.click();
	await expect(transform).toBeFocused();
	await page.mouse.move(0, 0);
	await expect(arrowOf(/^Transform/)).toHaveCSS('opacity', '0');
	await panel.getByRole('button', { name: /^Mesh Renderer/ }).press('Home');
	await expect(arrowOf(/^Transform/)).toHaveCSS('opacity', '1');
});

test('the arrow turns as its section opens, and as it closes', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	const panel = page.locator('[data-slot=playground] [data-slot=inspector-panel]');
	const header = panel.getByRole('button', { name: /^Mesh Renderer/ });
	const turned = () =>
		header.locator('svg').evaluate(
			(arrow) =>
				new Promise((resolve) => {
					arrow.addEventListener(
						'transitionend',
						(event) => (event as TransitionEvent).propertyName === 'rotate' && resolve(true)
					);
					arrow.closest('button')!.click();
				})
		);
	for (const isOpen of ['true', 'false']) {
		expect(await turned()).toBe(true);
		await expect(header).toHaveAttribute('aria-expanded', isOpen);
	}
});

for (const theme of ['dark', 'light'] as Theme[]) {
	test(`a dimmed card's values take their labels' grey, at 4.5:1 (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'inspector-panel', theme);
		const panel = page.locator('[data-slot=playground] [data-slot=inspector-panel]');
		const label = panel.getByText('Mass', { exact: true });
		const value = label.locator('xpath=following-sibling::*[1]');
		const grey = await styleOf(label, 'color');
		expect(await styleOf(value, 'color')).not.toBe(grey);
		await panel.getByRole('checkbox', { name: 'Rigidbody on' }).press('Space');
		await expect(value).toHaveCSS('color', grey);
		for (const text of [label, value]) {
			expect(await contrastOf(text)).toBeGreaterThanOrEqual(4.5);
		}
	});

	test(`a dimmed card's controls lose their accent, the pointer on them or not (${theme})`, async ({
		page
	}) => {
		await openDocsPage(page, 'inspector-panel', theme);
		const panel = page.locator('[data-slot=playground] [data-slot=inspector-panel]');
		const grey = await styleOf(panel.getByText('Mass', { exact: true }), 'color');
		const body = panel.locator('[data-slot=inspector-panel-body]').last();
		const button = body.getByRole('button', { name: 'Apply a force' });
		const toggle = body.getByRole('button', { name: 'Is Kinematic' });
		const accents = [
			[button, 'background-color'],
			[body.locator('[data-slot=checkbox] [data-part=control]'), 'background-color'],
			[body.locator('[data-slot=slider] [data-part=range]'), 'background-color'],
			[body.locator('[data-slot=slider] [role=slider]'), 'border-top-color'],
			[toggle, 'border-top-color'],
			[toggle, 'color']
		] as const;
		for (const [control, property] of accents) {
			await expect(control).not.toHaveCSS(property, grey);
		}
		await panel.getByRole('checkbox', { name: 'Rigidbody on' }).press('Space');
		for (const [control, property] of accents) {
			await expect(control).toHaveCSS(property, grey);
			await pointTo(control);
			await expect(control).toHaveCSS(property, grey);
		}
		await expect(toggle).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
		for (const control of [button, toggle]) {
			await pointTo(control);
			expect(await contrastOf(control)).toBeGreaterThanOrEqual(4.5);
		}
	});
}

test('a card is dragged past those in view, as what scrolls the panel does', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const panel = page.locator('[data-slot=inspector-panel]').first();
	// An element around the panel that only scrolls sideways isn't what scrolls it.
	await panel.evaluate((element) => {
		if (element.parentElement) element.parentElement.style.overflowX = 'auto';
	});
	const cards = panel.locator('[data-slot=inspector-panel-card]');
	const column = page.getByRole('region', { name: 'Components', exact: true });
	/** How far the panel can still be scrolled down, in pixels. */
	const below = () =>
		column.evaluate((element) => element.scrollHeight - element.clientHeight - element.scrollTop);
	expect(await below()).toBeGreaterThan(50);

	await cards.first().locator('[data-slot=inspector-panel-header]').hover();
	await cards.first().locator('[data-slot=inspector-panel-handle]').hover();
	await page.mouse.down();
	const view = await boxOf(column);
	// Twice: the first move starts the drag.
	await page.mouse.move(view.x + 60, view.y + view.height - 100);
	// Further from the edge than where the browser scrolls by itself, and a pixel at a time: a longer
	// move that ends on another element is told as the entering of it alone.
	await page.mouse.move(view.x + 60, view.y + view.height - 45, { steps: 55 });
	await expect.poll(below).toBeLessThan(1);
	await page.mouse.up();
	await expect(cards.last()).toContainText('Transform');
	await expect(page.getByText('Transform moved, 4 of 4')).toHaveRole('status');
});

test('a card moves from its menu, whose button keeps the focus', async ({ page }) => {
	await openDocsPage(page, 'inspector-panel');
	const button = page.getByRole('button', { name: 'Actions of Transform' });
	await button.focus();
	await page.keyboard.press('Enter');
	await page.getByRole('menuitem', { name: 'Move down' }).click();
	await expect(page.locator('[data-slot=inspector-panel-header]').nth(1)).toContainText(
		'Transform'
	);
	await expect(button).toBeFocused();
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

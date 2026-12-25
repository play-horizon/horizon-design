/**
 * Browser tests of `ConsolePanel`, on its docs page (200 lines, in a panel 20 rem high), in both
 * themes: rows are 24 px, 48 px under the touch density; the lines' texts, in each level's colour,
 * keep 4.5:1, a chosen line's too; the list opens scrolled to its end and stays there as lines
 * arrive, while it is hidden or resized too, but stays where it is once scrolled up; a chosen line
 * other than the last stays in view as lines arrive, are filtered or dropped; a line chosen at the
 * bottom stays in view above the line shown whole, whose longest word wraps; in a narrow panel the
 * toolbar wraps and a line's message keeps 96 px; whatever the panel's height, the line shown whole
 * is under the list, which keeps two rows and half of what they share, and a panel too low for both
 * scrolls; the keyboard focus draws the row ring inside the list; and visually hidden content
 * scrolls with the line shown whole.
 * @module
 */
import { expect, test, type Page } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	contrastOf,
	focusRingOf,
	openDocsPage,
	useTouchDensity,
	type Theme
} from '../../../test/browser.js';
import { expectHoldsHiddenContent } from '../../../test/scrolling.js';

function list(page: Page) {
	return page.getByRole('listbox', { name: 'Output' }).first();
}

/** Waits until the scroll events of what the page just did are handled: they come with a frame. */
async function twoFrames(page: Page) {
	await page.evaluate(
		() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
	);
}

/** Presses the docs page's button that adds a line `count` times, five a frame. */
async function addLines(page: Page, count: number) {
	await page.getByRole('button', { name: 'Add a line' }).evaluate(async (button, presses) => {
		for (let press = 1; press <= presses; press++) {
			(button as HTMLElement).click();
			if (press % 5 === 0) await new Promise(requestAnimationFrame);
		}
	}, count);
	await twoFrames(page);
}

/**
 * Whether the line written `message`'s row lies wholly inside the list's view, within the pixel the
 * browser rounds the view's height to.
 */
async function isInView(page: Page, message: string): Promise<boolean> {
	const view = await boxOf(list(page));
	const row = list(page).getByRole('option').filter({ hasText: message }).last();
	if ((await row.count()) === 0) return false;
	const box = await boxOf(row);
	return box.y > view.y - 1 && box.y + box.height < view.y + view.height + 1;
}

for (const theme of ['dark', 'light'] as Theme[]) {
	test(`rows are 24 px, 48 px under the touch density (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'console-panel', theme);
		const row = list(page).getByRole('option').last();
		expect((await boxOf(row)).height).toBe(24);
		await useTouchDensity(page);
		await expect
			.poll(async () => (await boxOf(list(page).getByRole('option').last())).height)
			.toBe(48);
	});

	test(`the lines keep 4.5:1, a chosen one too (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'console-panel', theme);
		const rows = list(page).getByRole('option');
		for (const row of (await rows.all()).slice(-5)) {
			for (const text of await row.locator('span:not([aria-hidden])').all()) {
				expect(await contrastOf(text)).toBeGreaterThanOrEqual(4.5);
			}
		}
		const error = rows.filter({ hasText: 'out of range' }).last();
		await error.click();
		await expect(error).toHaveAttribute('aria-selected', 'true');
		for (const text of await error.locator('span:not([aria-hidden])').all()) {
			expect(await contrastOf(text)).toBeGreaterThanOrEqual(4.5);
		}
	});
}

test('the list stays at its end as lines arrive, unless scrolled up', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	// The 200th line (index 199) is the fifth message, at 12:07:50.
	expect(await isInView(page, '12:07:50')).toBe(true);
	await page.getByRole('button', { name: 'Add a line' }).click();
	await expect.poll(() => isInView(page, '12:07:51')).toBe(true);
	await list(page).evaluate((element) => (element.scrollTop = 0));
	await page.getByRole('button', { name: 'Add a line' }).click();
	await expect(list(page).getByRole('option').first()).toContainText('12:04:31');
	expect(await isInView(page, '12:04:31')).toBe(true);
	expect(await isInView(page, '12:07:52')).toBe(false);
});

test('a line chosen at the bottom stays in view above the line shown whole', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	await list(page).getByRole('option').filter({ hasText: '12:07:50' }).click();
	await expect(page.locator('[data-slot=console-details]')).toBeVisible();
	await expect.poll(() => isInView(page, '12:07:50')).toBe(true);
});

test('the list stops following while a line other than the last is chosen', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	const contentHeight = () => list(page).evaluate((element) => element.scrollHeight);
	const add = page.getByRole('button', { name: 'Add a line' });
	const height = await contentHeight();
	await list(page).getByRole('option').filter({ hasText: '12:07:49' }).click();
	await expect(page.locator('[data-slot=console-details]')).toBeVisible();
	await add.click();
	await expect.poll(contentHeight).toBe(height + 24);
	expect(await isInView(page, '12:07:49')).toBe(true);
	expect(await isInView(page, '12:07:51')).toBe(false);
	// The last line chosen, it follows again.
	await list(page).press('End');
	await expect.poll(() => isInView(page, '12:07:51')).toBe(true);
	await add.click();
	await expect.poll(() => isInView(page, '12:07:52')).toBe(true);
});

test('choosing a line with less to show does not make the list follow again', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	const details = page.locator('[data-slot=console-details]');
	const contentHeight = () => list(page).evaluate((element) => element.scrollHeight);
	const height = await contentHeight();
	// An error and its stack trace, then the warning before it, which has none.
	await list(page).getByRole('option').filter({ hasText: '12:07:49' }).click();
	await expect(details).toContainText('onRoundEnd');
	await list(page).getByRole('option').filter({ hasText: '12:07:48' }).click();
	await expect(details).not.toContainText('onRoundEnd');
	// The scroll event of the list brought back comes before the next frame.
	await twoFrames(page);
	for (let count = 0; count < 12; count++) {
		await page.getByRole('button', { name: 'Add a line' }).click();
	}
	await expect.poll(contentHeight).toBe(height + 12 * 24);
	expect(await isInView(page, '12:07:48')).toBe(true);
});

test('a line chosen just as another arrives stays in view', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	const contentHeight = () => list(page).evaluate((element) => element.scrollHeight);
	const height = await contentHeight();
	const add = page.getByRole('button', { name: 'Add a line' });
	const option = (time: string) => list(page).getByRole('option').filter({ hasText: time });
	// The last line, which the list follows; then, before the frame that sends the list's scroll to
	// the arriving line, the first message's line under the same details' height.
	await option('12:07:50').click();
	await expect(page.locator('[data-slot=console-details]')).toBeVisible();
	const chosen = await option('12:07:46').elementHandle();
	await add.evaluate(async (button: HTMLElement, line) => {
		button.click();
		await Promise.resolve();
		await new Promise((done) => setTimeout(done));
		(line as HTMLElement).click();
		await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
		for (let count = 0; count < 12; count++) button.click();
	}, chosen);
	await expect.poll(contentHeight).toBe(height + 13 * 24);
	expect(await isInView(page, '12:07:46')).toBe(true);
});

test('a chosen line hidden by a filter comes back in view', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	const search = page.getByRole('searchbox', { name: 'Filter' }).first();
	await list(page).getByRole('option').filter({ hasText: '12:07:46' }).click();
	await search.fill('no such line');
	await expect(list(page).getByRole('option')).toHaveCount(0);
	// The scroll event of the emptied list comes before the next frame.
	await twoFrames(page);
	await search.fill('');
	await expect(list(page).getByRole('option').first()).toBeAttached();
	await addLines(page, 12);
	expect(await isInView(page, '12:07:46')).toBe(true);
});

test('the only match of a filter, chosen, stays in view once the filter is cleared', async ({
	page
}) => {
	await openDocsPage(page, 'console-panel');
	await page.getByRole('button', { name: 'Clear the console' }).first().click();
	await addLines(page, 5);
	const search = page.getByRole('searchbox', { name: 'Filter' }).first();
	await search.fill('Index 7');
	await list(page).getByRole('option').click();
	await search.fill('');
	await addLines(page, 60);
	expect(await isInView(page, '12:04:34')).toBe(true);
});

test('a chosen line stays in view through a hidden panel and one too short for it', async ({
	page
}) => {
	await openDocsPage(page, 'console-panel');
	await list(page).getByRole('option').filter({ hasText: '12:07:46' }).click();
	await expect(page.locator('[data-slot=console-details]')).toBeVisible();
	const panel = page.locator('[data-slot=console-panel]').first();
	const button = await page.getByRole('button', { name: 'Add a line' }).elementHandle();
	// Hidden, and a line added, before the frame that sends the list's scroll.
	await panel.evaluate((element, add) => {
		element.querySelector('[data-slot=virtual-list]')!.scrollTop -= 24;
		element.style.display = 'none';
		(add as HTMLElement).click();
	}, button);
	await addLines(page, 12);
	await panel.evaluate((element) => (element.style.display = ''));
	await expect.poll(() => isInView(page, '12:07:46')).toBe(true);
	// The list 12 px high, half a row.
	await panel.evaluate((element) => {
		const listHeight = element.querySelector('[data-slot=virtual-list]')!.clientHeight;
		element.style.height = `${element.clientHeight - listHeight + 12}px`;
	});
	await addLines(page, 12);
	await panel.evaluate((element) => (element.style.height = ''));
	await twoFrames(page);
	await addLines(page, 12);
	expect(await isInView(page, '12:07:46')).toBe(true);
});

test('a filter that hides every line makes the list follow again, no line chosen', async ({
	page
}) => {
	await openDocsPage(page, 'console-panel');
	const search = page.getByRole('searchbox', { name: 'Filter' }).first();
	await list(page).evaluate((element) => (element.scrollTop = 0));
	await twoFrames(page);
	await search.fill('no such line');
	await expect(list(page).getByRole('option')).toHaveCount(0);
	await search.fill('');
	await expect.poll(() => isInView(page, '12:07:50')).toBe(true);
});

test('scrolling down to the end follows again, a line chosen', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	const add = page.getByRole('button', { name: 'Add a line' });
	const contentHeight = () => list(page).evaluate((element) => element.scrollHeight);
	const height = await contentHeight();
	await list(page).getByRole('option').filter({ hasText: '12:07:46' }).click();
	await expect(page.locator('[data-slot=console-details]')).toBeVisible();
	await add.click();
	await expect.poll(contentHeight).toBe(height + 24);
	expect(await isInView(page, '12:07:51')).toBe(false);
	await list(page).evaluate((element) => (element.scrollTop = element.scrollHeight));
	await twoFrames(page);
	await add.click();
	await expect.poll(() => isInView(page, '12:07:52')).toBe(true);
});

test('a list whose lines all fit follows the next ones', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	await page.getByRole('button', { name: 'Clear the console' }).first().click();
	await addLines(page, 40);
	await list(page).evaluate((element) => (element.scrollTop = 0));
	await twoFrames(page);
	// One line out of five: 8 fit in the list, 20 don't.
	await page.getByRole('searchbox', { name: 'Filter' }).first().fill('Index 7');
	await expect(list(page).getByRole('option')).toHaveCount(8);
	await addLines(page, 60);
	await expect.poll(() => isInView(page, '12:06:09')).toBe(true);
});

test('a chosen line stays in view as older ones are dropped, until it is', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	// 200 lines at first, 250 at most: the 60 lines drop the 30 oldest, the 220 the chosen one too.
	await addLines(page, 20);
	await list(page).getByRole('option').filter({ hasText: '12:08:10' }).click();
	await list(page).press('ArrowUp');
	await addLines(page, 60);
	expect(await isInView(page, '12:08:09')).toBe(true);
	await addLines(page, 220);
	await expect(page.locator('[data-slot=console-details]')).toBeHidden();
	await list(page).evaluate((element) => (element.scrollTop = element.scrollHeight));
	await twoFrames(page);
	await addLines(page, 12);
	// The 512th line.
	expect(await isInView(page, '12:13:02')).toBe(true);
});

test('the list is still at its end once shown again or resized', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	const panel = page.locator('[data-slot=console-panel]').first();
	await panel.evaluate((element) => (element.style.display = 'none'));
	await addLines(page, 20);
	await panel.evaluate((element) => (element.style.display = ''));
	await expect.poll(() => isInView(page, '12:08:10')).toBe(true);
	await panel.evaluate(async (element) => {
		for (let height = 300; height >= 160; height -= 20) {
			element.style.height = `${height}px`;
			await new Promise(requestAnimationFrame);
		}
	});
	await expect.poll(() => isInView(page, '12:08:10')).toBe(true);
});

test('a cleared list follows its new lines, after a choice too', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	const add = page.getByRole('button', { name: 'Add a line' });
	const clear = page.getByRole('button', { name: 'Clear the console' }).first();
	await clear.click();
	await add.click();
	await add.click();
	await list(page).getByRole('option').filter({ hasText: '12:04:31' }).click();
	await expect(page.locator('[data-slot=console-details]')).toBeVisible();
	await clear.click();
	await expect(list(page).getByRole('option')).toHaveCount(0);
	// 20 lines of 24 px, in a panel 320 px high.
	for (let count = 0; count < 20; count++) await add.click();
	await expect.poll(() => isInView(page, '12:04:50')).toBe(true);
});

test('a long message and a long location stay inside the panel', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	const panel = cardTitled(page, 'Long texts').locator('[data-slot=console-panel]');
	await panel.getByRole('option').first().click();
	const details = panel.locator('[data-slot=console-details]');
	await expect(details).toBeVisible();
	const [scrolled, shown] = await details.evaluate((element) => [
		element.scrollWidth,
		element.clientWidth
	]);
	expect(scrolled).toBe(shown);
	const message = panel.getByRole('option').first().locator('.flex-1');
	expect((await boxOf(message)).width).toBeGreaterThanOrEqual(96);
});

test('in a narrow panel, the levels go under the search field', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	const panel = cardTitled(page, 'Long texts').locator('[data-slot=console-panel]');
	await panel.evaluate((element) => (element.style.width = '240px'));
	const toolbar = await boxOf(panel.locator('[data-slot=console-toolbar]'));
	const search = await boxOf(panel.locator('[data-field-frame]'));
	const levels = await boxOf(panel.locator('[data-slot=console-levels]'));
	// The toolbar's width less its padding of 4 px each side.
	expect(search.width).toBe(232);
	expect(levels.y).toBeGreaterThanOrEqual(search.y + search.height);
	expect(levels.x + levels.width).toBeLessThanOrEqual(toolbar.x + toolbar.width);
	const message = panel.getByRole('option').first().locator('.flex-1');
	expect((await boxOf(message)).width).toBeGreaterThanOrEqual(96);
});

test('the keyboard focus draws the row ring inside the list', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	await page.getByRole('searchbox', { name: 'Filter' }).first().focus();
	// From the search field, past the four level toggles and the clear button.
	for (let step = 0; step < 6; step++) await page.keyboard.press('Tab');
	await expect(list(page)).toBeFocused();
	await page.keyboard.press('Home');
	await expect.poll(() => focusRingOf(list(page))).toBe('row');
	await expect(list(page).getByRole('option', { selected: true })).toContainText('12:04:31');
});

test('hidden content scrolls with the line shown whole', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	await list(page).getByRole('option').last().click();
	await expectHoldsHiddenContent(page.locator('[data-slot=console-details]').first());
});

test('the line shown whole leaves the list its rows at every height', async ({ page }) => {
	await openDocsPage(page, 'console-panel');
	const panel = page.locator('[data-slot=console-panel]').first();
	const details = page.locator('[data-slot=console-details]');
	// An error and its stack trace, longer than the 160 px the details take at most.
	await list(page).getByRole('option').filter({ hasText: '12:07:49' }).click();
	await details.locator('pre').evaluate((trace) => (trace.textContent += '\nat step'.repeat(20)));
	const toolbar = (await boxOf(page.locator('[data-slot=console-toolbar]').first())).height;
	/** The heights of the list and of the details, the two sharing `shared` pixels. */
	const heights = async (shared: number) => {
		await panel.evaluate((element, height) => {
			element.style.flex = 'none';
			element.style.height = `${height}px`;
		}, toolbar + shared);
		await twoFrames(page);
		expect(await isInView(page, '12:07:49')).toBe(true);
		return [(await boxOf(list(page))).height, (await boxOf(details)).height];
	};
	/** How far the panel scrolls. */
	const scrolledPixels = () =>
		panel.evaluate((element) => element.scrollHeight - element.clientHeight);
	expect(await heights(400)).toEqual([240, 160]);
	expect(await heights(200)).toEqual([100, 100]);
	// Half would leave the list less than its two rows of 24 px.
	expect(await heights(90)).toEqual([48, 42]);
	expect(await heights(81)).toEqual([48, 33]);
	expect(await scrolledPixels()).toBe(0);
	// Too low for two rows and a line of the details, 33 px: the panel scrolls by what is missing.
	expect(await heights(80)).toEqual([48, 33]);
	expect(await scrolledPixels()).toBe(1);
	expect(await heights(48)).toEqual([48, 33]);
	expect(await scrolledPixels()).toBe(33);
	// Sized by a least height alone, the panel leaves the details their 160 px, and the list the rest.
	await panel.evaluate((element, height) => {
		element.style.height = 'auto';
		element.style.minHeight = `${height}px`;
	}, toolbar + 300);
	await twoFrames(page);
	expect((await boxOf(list(page))).height).toBe(140);
	expect((await boxOf(details)).height).toBe(160);
	expect((await boxOf(panel)).height).toBe(toolbar + 300);
	await panel.evaluate((element) => (element.style.minHeight = '0'));
	await heights(48);
	const [listBox, detailsBox] = [await boxOf(list(page)), await boxOf(details)];
	expect(detailsBox.y).toBe(listBox.y + listBox.height);
	expect(detailsBox.width).toBe(listBox.width);
	// With no line shown whole, the list takes what there is, and nothing scrolls.
	await page.getByRole('searchbox', { name: 'Filter' }).first().fill('no such line');
	await expect(details).toHaveCount(0);
	expect((await boxOf(list(page))).height).toBe(48);
	expect(await scrolledPixels()).toBe(0);
});

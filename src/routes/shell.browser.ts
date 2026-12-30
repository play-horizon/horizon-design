/**
 * Browser tests of the docs site's shell (`+layout.svelte`): the skip link moves the focus to the
 * page, which a click doesn't focus; a phone gets the sidebar behind a menu button, and no page
 * scrolls sideways on it; a link clicked while a page slides, alone or in the
 * document's transition, opens its page, and what floats over the
 * page stays there and takes clicks; the sidebar shows the
 * current page's entry; and a search with no match says so.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, pixelAt, styleOf } from '../test/browser.js';
import { pageOrder } from './navigation.js';

test('the skip link moves the focus to the page, which draws no ring', async ({ page }) => {
	await openDocsPage(page, 'steps');
	await page.keyboard.press('Tab');
	await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
	await page.keyboard.press('Enter');
	const main = page.locator('main#main-content');
	await expect(main).toBeFocused();
	expect(await styleOf(main, 'outline-style')).toBe('none');
	await page.keyboard.press('Tab');
	expect(await main.evaluate((element) => element.contains(document.activeElement))).toBe(true);
});

test('a click on the page leaves it unfocused, so Tab goes on from the click', async ({ page }) => {
	await openDocsPage(page, 'steps');
	await page.getByRole('link', { name: 'Skip to content' }).focus();
	await page.keyboard.press('Enter');
	const card = cardTitled(page, 'Sign-up');
	await card.locator('[data-slot=card-title]').click();
	await expect(page.locator('main#main-content')).not.toBeFocused();
	await page.keyboard.press('Tab');
	await expect(card.getByRole('tab', { name: 'Account' })).toBeFocused();
});

test('a phone gets the sidebar behind a menu button', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await openDocsPage(page, 'steps');
	await expect(page.locator('[data-slot=sidebar]')).toBeHidden();
	await page.getByRole('button', { name: 'Open the menu' }).click();
	const menu = page.getByRole('dialog', { name: 'Components' });
	await expect(menu.getByRole('navigation', { name: 'Components' })).toBeVisible();
	await menu.getByRole('link', { name: 'Pagination', exact: true }).click();
	await expect(page).toHaveURL(/\/pagination$/);
	await expect(menu).toBeHidden();
});

for (const id of pageOrder) {
	test(`/${id} doesn't scroll sideways on a phone`, async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await openDocsPage(page, id);
		const main = page.locator('main#main-content');
		expect(await main.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
	});
}

for (const { name, mark } of [
	{ name: 'the page alone', mark: 'alone' },
	{ name: 'the whole document', mark: '' }
]) {
	test(`a link clicked while a page slides opens its page (${name})`, async ({ page }) => {
		await openDocsPage(page, 'action-bar');
		await page
			.locator('[data-slide-region]')
			.evaluate((region, value) => region.setAttribute('data-slide-region', value), mark);
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		// The slide is held at its first frame, so the click falls inside it whatever the machine's load.
		await page.addStyleTag({
			content: `::view-transition-group(hd-slide), ::view-transition-old(hd-slide),
			::view-transition-new(hd-slide) { animation-play-state: paused !important; }`
		});
		const sidebar = page.getByRole('navigation', { name: 'Components' });
		const next = await boxOf(sidebar.getByRole('link', { name: 'Clipboard' }));
		await sidebar.getByRole('link', { name: 'Button Group' }).click();
		await page.waitForFunction(() =>
			document
				.getAnimations()
				.some(
					({ effect }) =>
						effect instanceof KeyframeEffect && effect.pseudoElement?.includes('hd-slide')
				)
		);
		await page.mouse.click(next.x + next.width / 2, next.y + next.height / 2);
		await expect(page).toHaveURL(/\/clipboard$/);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Clipboard');
	});
}

test('what floats over a page that slides stays over it and takes clicks', async ({ page }) => {
	await openDocsPage(page, 'action-bar');
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	const region = page.locator('[data-slide-region]');
	const { x, y } = await boxOf(region);
	await region.evaluate((element) => {
		const button = document.createElement('button');
		button.style.cssText =
			'position: fixed; width: 80px; height: 40px; z-index: 5; background: rgb(0 255 0)';
		button.style.left = `${element.getBoundingClientRect().left + 40}px`;
		button.style.top = `${element.getBoundingClientRect().top + 40}px`;
		button.addEventListener('click', () => (button.dataset.clicked = ''));
		button.dataset.testid = 'floating';
		element.after(button);
	});
	// Held at its first frame, where the page left covers the whole region.
	await page.addStyleTag({
		content: `::view-transition-group(hd-slide), ::view-transition-old(hd-slide),
			::view-transition-new(hd-slide) { animation-play-state: paused !important; }`
	});
	await page
		.getByRole('navigation', { name: 'Components' })
		.getByRole('link', { name: 'Button Group' })
		.click();
	await expect(region).toHaveAttribute('data-slide');
	await page.waitForFunction(() =>
		document
			.getAnimations()
			.some(
				({ effect }) =>
					effect instanceof KeyframeEffect && effect.pseudoElement?.includes('hd-slide')
			)
	);
	expect(await pixelAt(page, x + 50, y + 50)).toEqual([0, 255, 0]);
	await page.mouse.click(x + 80, y + 60);
	await expect(page.getByTestId('floating')).toHaveAttribute('data-clicked');
});

test("the sidebar scrolls the current page's entry into view", async ({ page }) => {
	await openDocsPage(page, 'virtual-tree');
	const sidebar = page.getByRole('navigation', { name: 'Components' });
	const entry = sidebar.getByRole('link', { name: 'Virtual Tree' });
	await expect(entry).toHaveAttribute('aria-current', 'page');
	const list = await boxOf(sidebar.locator('[data-slot=sidebar-content]'));
	const box = await boxOf(entry);
	expect(box.y).toBeGreaterThanOrEqual(list.y);
	expect(box.y + box.height).toBeLessThanOrEqual(list.y + list.height);
});

test('a search with no match says so, and searches the foundations too', async ({ page }) => {
	await openDocsPage(page, 'steps');
	const sidebar = page.getByRole('navigation', { name: 'Components' });
	const search = page.getByRole('textbox', { name: 'Search components' });
	await search.fill('nothing like this');
	await expect(sidebar.getByRole('status')).toHaveText('No components match');
	await expect(sidebar.getByRole('link')).toHaveCount(0);
	await search.fill('tokens');
	await expect(sidebar.getByRole('status')).toHaveText('');
	await expect(sidebar.getByRole('link')).toHaveText(['Tokens and motion']);
});

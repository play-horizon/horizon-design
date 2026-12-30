/**
 * Browser tests of `Button`, on its docs page: loading keeps the button's width and its name, with
 * the spinner centred over the hidden content, and more presses leave it the focus; a long text is cut at the end of the button, never
 * wider than its container; the pointer lays the hover over a neutral button's fill, which stays; and a press shrinks it only while motion isn't reduced.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, pointTo, styleOf } from '../../../test/browser.js';

test('loading keeps the width, with the spinner centred', async ({ page }) => {
	await openDocsPage(page, 'button');
	const example = page.getByTestId('playground-example').first();
	const button = example.getByRole('button', { name: 'Play' });
	const before = await boxOf(button);

	await page.getByText('loading', { exact: true }).click();
	await expect(button).toHaveAttribute('aria-busy', 'true');
	const loading = await boxOf(button);
	expect(loading.width).toBe(before.width);
	expect(loading.height).toBe(before.height);
	await expect(button).toHaveAccessibleName('Play');
	await expect(button.locator('[data-slot=button-content]')).toHaveCSS('opacity', '0');
	const spinner = await boxOf(button.locator('[data-slot=spinner]'));
	expect(spinner.x + spinner.width / 2).toBeCloseTo(loading.x + loading.width / 2, 1);
	expect(spinner.y + spinner.height / 2).toBeCloseTo(loading.y + loading.height / 2, 1);
});

test('pressing a loading button again leaves it the focus', async ({ page }) => {
	await openDocsPage(page, 'button');
	// A press would shrink a button that is on.
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.getByText('loading', { exact: true }).click();
	const button = page
		.getByTestId('playground-example')
		.first()
		.getByRole('button', { name: 'Play' });
	await expect(button).toHaveAttribute('aria-busy', 'true');
	await button.focus();
	await pointTo(button);
	for (const press of ['first', 'second']) {
		await page.mouse.down();
		expect(await styleOf(button, 'scale'), press).toBe('1');
		await expect(button, press).toBeFocused();
		await page.mouse.up();
		await expect(button, press).toBeFocused();
	}
	await expect(button).toHaveCSS('cursor', 'not-allowed');
});

test('a long text is cut at the end of its container', async ({ page }) => {
	await openDocsPage(page, 'button');
	const column = page.getByTestId('long-text');
	const columnBox = await boxOf(column);
	expect(columnBox.width).toBe(192);
	const overflows = (element: HTMLElement) => element.scrollWidth > element.clientWidth;
	for (const name of ['Publish this update to every server', 'Play with your friends tonight']) {
		const box = await boxOf(column.getByRole('button', { name }));
		expect(box.x, name).toBe(columnBox.x);
		expect(box.width, name).toBe(192);
	}
	const plain = column.getByRole('button', { name: 'Publish this update to every server' });
	expect(await plain.locator('[data-slot=button-content]').evaluate(overflows)).toBe(true);
	const truncated = column.getByText('Play with your friends tonight');
	await expect(truncated).toHaveCSS('text-overflow', 'ellipsis');
	expect(await truncated.evaluate(overflows)).toBe(true);
});

test("the pointer keeps a neutral button's fill, under the hover", async ({ page }) => {
	await openDocsPage(page, 'button');
	const button = cardTitled(page, 'Sizes').getByRole('button', { name: 'Medium' });
	const fill = await styleOf(button, 'background-color');
	const overlay = await styleOf(button, 'background-image');
	await pointTo(button);
	expect(await styleOf(button, 'background-color')).toBe(fill);
	await expect.poll(() => styleOf(button, 'background-image')).not.toBe(overlay);
});

test('a press shrinks it, unless motion is reduced', async ({ page }) => {
	await openDocsPage(page, 'button');
	const button = cardTitled(page, 'Sizes').getByRole('button', { name: 'Medium' });
	await button.hover();
	await page.mouse.down();
	await expect.poll(() => styleOf(button, 'scale')).toBe('1');
	await page.mouse.up();

	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await button.hover();
	await page.mouse.down();
	await expect.poll(() => styleOf(button, 'scale')).toBe('0.98');
	await page.mouse.up();
});

/**
 * Browser tests of `FloatingPanel`, on its docs page: a long title wraps beside a close button
 * kept at its full size, a 26 px square, the panel zooms out where it is as it closes (at once
 * under reduced motion), its trigger closes it as it opened it, by mouse and by key, unless the
 * app refuses, with its tooltip, and long content scrolls in its body alone.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, restingBoxOf, styleOf } from '../../../test/browser.js';
import { expectOnlyBodyScrolls } from '../../../test/scrolling.js';

/** The panel whose body says `text`, open or not. */
function panelSaying(page: Page, text: string): Locator {
	return page.locator('[data-slot=floating-panel-content]').filter({ hasText: text });
}

test('a long title wraps beside a full-size close button', async ({ page }) => {
	await openDocsPage(page, 'floating-panel');
	await cardTitled(page, 'Long title').getByRole('button', { name: 'Open the properties' }).click();
	const panel = panelSaying(page, 'Position, rotation and scale.');
	// Measured as the panel zooms in, its button would be smaller.
	await restingBoxOf(panel);
	const close = await boxOf(panel.getByRole('button', { name: 'Close' }));
	expect(close.width).toBe(26);
	expect(close.height).toBe(26);
	const titleElement = panel.locator('[data-slot=floating-panel-title]');
	const title = await boxOf(titleElement);
	expect(title.x + title.width).toBeLessThanOrEqual(close.x);
	const lineHeight = parseFloat(await styleOf(titleElement, 'line-height'));
	expect(title.height).toBeGreaterThanOrEqual(2 * lineHeight - 1);
});

test('the panel zooms out where it is as its button closes it', async ({ page }) => {
	await openDocsPage(page, 'floating-panel');
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	// The exit animation hardly leaves its start, so the closing panel can be read.
	await page.addStyleTag({
		content:
			'[data-slot=floating-panel-content][data-state=closed] { animation-duration: 1000s !important; }'
	});
	await cardTitled(page, 'Resizable').getByRole('button', { name: 'Open the settings' }).click();
	const panel = panelSaying(page, 'Drag the header to move');
	await expect(panel).toHaveAttribute('data-state', 'open');
	const open = await restingBoxOf(panel);
	await panel.getByRole('button', { name: 'Close' }).click();
	await expect(panel).toHaveAttribute('data-state', 'closed');
	expect(await styleOf(panel, 'animation-name')).toBe('zoom-out');
	const closing = await boxOf(panel);
	for (const side of ['x', 'y', 'width', 'height'] as const) {
		expect(closing[side]).toBeCloseTo(open[side], 0);
	}
});

test('under reduced motion, the closing panel is gone at once', async ({ page }) => {
	await openDocsPage(page, 'floating-panel');
	await cardTitled(page, 'Resizable').getByRole('button', { name: 'Open the settings' }).click();
	const panel = panelSaying(page, 'Drag the header to move');
	await expect(panel).toBeVisible();
	expect(await styleOf(panel, 'animation-duration')).toBe('1e-05s');
	await panel.getByRole('button', { name: 'Close' }).click();
	await expect(panel).toBeHidden();
});

for (const [way, press] of [
	['a click', (trigger: Locator) => trigger.click()],
	['Enter', (trigger: Locator) => trigger.press('Enter')],
	['Space', (trigger: Locator) => trigger.press('Space')]
] as const) {
	test(`its trigger closes it with ${way}, unless the app refuses`, async ({ page }) => {
		await openDocsPage(page, 'floating-panel');
		const trigger = cardTitled(page, 'Kept open').getByRole('button', { name: 'Change the name' });
		await press(trigger);
		const panel = panelSaying(page, 'Keep it open');
		await expect(panel).toHaveAttribute('data-state', 'open');
		await press(trigger);
		await expect(panel).toHaveAttribute('data-state', 'open');
		await panel.getByText('Keep it open').click();
		await press(trigger);
		await expect(panel).toBeHidden();
		await expect(trigger).toBeFocused();
		await press(trigger);
		await expect(panel).toBeVisible();
	});
}

test("an icon trigger's tooltip closes with the panel", async ({ page }) => {
	await openDocsPage(page, 'floating-panel');
	const trigger = cardTitled(page, 'Icon trigger').getByRole('button');
	await trigger.press('Enter');
	const panel = panelSaying(page, "The selected object's properties.");
	await expect(panel).toHaveAttribute('data-state', 'open');
	await expect(panel).toBeFocused();
	await trigger.focus();
	const tooltip = page.getByRole('tooltip', { name: 'Open the inspector' });
	await expect(tooltip).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(panel).toBeHidden();
	await expect(tooltip).toBeHidden();
});

test("an icon trigger's tooltip closes on a key press the app refuses", async ({ page }) => {
	await openDocsPage(page, 'floating-panel');
	const trigger = cardTitled(page, 'Kept open').getByRole('button', { name: 'Change the name' });
	await trigger.press('Enter');
	const panel = panelSaying(page, 'Keep it open');
	await expect(panel).toBeFocused();
	await trigger.focus();
	const tooltip = page.getByRole('tooltip', { name: 'Change the name' });
	await expect(tooltip).toBeVisible();
	await page.keyboard.press('Enter');
	await expect(tooltip).toBeHidden();
	await expect(panel).toHaveAttribute('data-state', 'open');
});

test('long content scrolls in the body, the title staying in view', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 500 });
	await openDocsPage(page, 'floating-panel');
	await cardTitled(page, 'Long content')
		.getByRole('button', { name: 'Choose the notifications' })
		.click();
	const panel = panelSaying(page, 'Notify me of event 40');
	await expect(panel).toBeVisible();
	await expectOnlyBodyScrolls(
		panel,
		panel.locator('[data-slot=floating-panel-body]'),
		panel.getByRole('switch', { name: 'Notify me of event 40' })
	);
	await expect(panel.getByText('Notifications', { exact: true })).toBeInViewport();
});

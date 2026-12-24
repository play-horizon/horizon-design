/**
 * Browser tests of `FloatingPanel`, on its docs page: a long title wraps beside a close button kept
 * at its full size, a 26 px square, the panel zooms out as it closes (at once under reduced
 * motion), and long content scrolls in its body alone.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { expectOnlyBodyScrolls } from '../../../test/scrolling.js';

/** The panel whose body says `text`, open or not. */
function panelSaying(page: Page, text: string): Locator {
	return page.locator('[data-slot=floating-panel-content]').filter({ hasText: text });
}

test('a long title wraps beside a full-size close button', async ({ page }) => {
	await openDocsPage(page, 'floating-panel');
	await cardTitled(page, 'Long title').getByRole('button', { name: 'Open the properties' }).click();
	const panel = panelSaying(page, 'Position, rotation and scale.');
	await expect(panel).toBeVisible();
	const close = await boxOf(panel.getByRole('button', { name: 'Close' }));
	expect(close.width).toBe(26);
	expect(close.height).toBe(26);
	const titleElement = panel.locator('[data-slot=floating-panel-title]');
	const title = await boxOf(titleElement);
	expect(title.x + title.width).toBeLessThanOrEqual(close.x);
	const lineHeight = parseFloat(await styleOf(titleElement, 'line-height'));
	expect(title.height).toBeGreaterThanOrEqual(2 * lineHeight - 1);
});

test('the panel zooms out as it closes', async ({ page }) => {
	await openDocsPage(page, 'floating-panel');
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	// The exit animation is held where it starts, so the closing panel can be read.
	await page.addStyleTag({
		content:
			'[data-slot=floating-panel-content][data-state=closed] { animation-play-state: paused !important; }'
	});
	await cardTitled(page, 'Resizable').getByRole('button', { name: 'Open the settings' }).click();
	const panel = panelSaying(page, 'Drag the header to move');
	await expect(panel).toHaveAttribute('data-state', 'open');
	await panel.getByRole('button', { name: 'Close' }).click();
	await expect(panel).toHaveAttribute('data-state', 'closed');
	expect(await styleOf(panel, 'animation-name')).toBe('zoom-out');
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

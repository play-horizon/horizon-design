/**
 * Browser tests of `Tour`, on its docs page: a step is drawn on the overlays' raised surface, with
 * buttons on the control scale and the overlays' 26 px close button on the title's line, the close
 * icon in the muted text colour at full opacity, and a title in normal letter spacing whose
 * wrapped lines don't touch and stop before the close button; started with the keyboard, the tour
 * focuses its step, not the close button, and so it does when the focused action leaves with its
 * step.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, restingBoxOf, styleOf } from '../../../test/browser.js';
import { expectCloseOnTitle } from '../../../test/overlay.js';

/**
 * Starts the "Dialogs" card's tour and waits for its first step to rest: shown, its zoom-in ended,
 * so its boxes are measured at their size, not scaled down mid-way.
 */
async function startDialogs(page: Page): Promise<Locator> {
	await openDocsPage(page, 'tour');
	await cardTitled(page, 'Dialogs').getByRole('button', { name: 'Start the tour' }).click();
	const step = page.locator('[data-slot=tour-content]');
	await expect(step).toBeVisible();
	await restingBoxOf(step);
	return step;
}

test('a step has the raised surface, rounding and border of the other overlays', async ({
	page
}) => {
	const step = await startDialogs(page);
	const expected = await page.evaluate(() => {
		const probe = document.createElement('div');
		probe.className = 'rounded-xl border border-border-strong bg-raised';
		document.body.append(probe);
		const style = getComputedStyle(probe);
		const values = {
			background: style.backgroundColor,
			radius: style.borderTopLeftRadius,
			border: style.borderTopColor
		};
		probe.remove();
		return values;
	});
	expect(await styleOf(step, 'background-color')).toBe(expected.background);
	expect(await styleOf(step, 'border-top-left-radius')).toBe(expected.radius);
	expect(await styleOf(step, 'border-top-color')).toBe(expected.border);
});

test('its buttons are on the control scale', async ({ page }) => {
	const step = await startDialogs(page);
	const next = await boxOf(step.getByRole('button', { name: 'Next' }));
	expect(next.height).toBe(30);
	await expectCloseOnTitle(
		step.getByRole('button', { name: 'Close the tour' }),
		step.locator('[data-slot=tour-title]')
	);
});

test('the close icon is drawn at full opacity in the muted colour', async ({ page }) => {
	const step = await startDialogs(page);
	const close = step.getByRole('button', { name: 'Close the tour' });
	const muted = await styleOf(step.locator('[data-slot=tour-description]'), 'color');
	expect(await styleOf(close, 'opacity')).toBe('1');
	expect(await styleOf(close, 'color')).toBe(muted);
});

test('a long title wraps with room between its lines, before the close button', async ({
	page
}) => {
	const step = await startDialogs(page);
	await step.getByRole('button', { name: 'Next' }).click();
	const heading = step.locator('[data-slot=tour-title]');
	await expect(heading).toHaveText(/^Back and Next move/);
	expect(await styleOf(heading, 'letter-spacing')).toBe('normal');
	const fontSize = parseFloat(await styleOf(heading, 'font-size'));
	const lineHeight = parseFloat(await styleOf(heading, 'line-height'));
	expect(lineHeight).toBeGreaterThanOrEqual(1.3 * fontSize);
	const title = await boxOf(heading);
	const close = await boxOf(step.getByRole('button', { name: 'Close the tour' }));
	expect(title.height).toBeGreaterThanOrEqual(2 * lineHeight - 1);
	expect(title.x + title.width).toBeLessThanOrEqual(close.x);
	expect(Math.abs(close.y + close.height / 2 - (title.y + lineHeight / 2))).toBeLessThanOrEqual(1);
});

test('started with the keyboard, it focuses its step, not the close button', async ({ page }) => {
	await openDocsPage(page, 'tour');
	await cardTitled(page, 'Dialogs').getByRole('button', { name: 'Start the tour' }).focus();
	await page.keyboard.press('Enter');
	const step = page.locator('[data-slot=tour-content]');
	await expect(step).toBeVisible();
	await expect(step).toBeFocused();
	expect(await styleOf(step, 'outline-style')).toBe('none');
	await expect(page.getByRole('tooltip', { name: 'Close the tour' })).toHaveCount(0);

	await page.keyboard.press('Tab');
	await expect(step.getByRole('button', { name: 'Close the tour' })).toBeFocused();
});

test('when the focused action leaves with its step, the focus goes to the step', async ({
	page
}) => {
	const step = await startDialogs(page);
	const next = step.getByRole('button', { name: 'Next' });
	await next.focus();
	await page.keyboard.press('Enter');
	await expect(step.getByRole('button', { name: 'Back' })).toBeVisible();
	await expect(next).toBeFocused();

	// The last step has Finish in place of Next.
	await page.keyboard.press('Enter');
	await expect(step.getByRole('button', { name: 'Finish' })).toBeVisible();
	await expect(step).toBeFocused();
	await expect(page.getByRole('tooltip', { name: 'Close the tour' })).toHaveCount(0);
});

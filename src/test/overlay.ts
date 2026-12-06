/**
 * Browser test helpers shared by the overlays: `expectCloseOnTitle` checks a close button is a
 * small `IconButton`, 26 px square, centred on the title's first line (`Dialog`, `Sheet`,
 * `Drawer`, `Popover`, `Tour`, `Toast`), and `expectFooterBand` that a footer is one band, on the
 * surface colour under a border (`Dialog`, `AlertDialog`, `Sheet`, `Drawer`, `Popover`). `Tour`'s
 * footer is a plain row of its step's actions, and a `Toast` has none.
 * @module
 */
import { expect, type Locator, type Page } from '@playwright/test';
import { boxOf, isNear, pixelAt, restingBoxOf, styleOf, tokenRgb } from './browser.js';

/** The small control height of `scale.css`, which every overlay's close button has. */
const closeSize = 26;

/** Checks `close` is a 26 px square whose centre is level with the middle of `title`'s first line. */
export async function expectCloseOnTitle(close: Locator, title: Locator): Promise<void> {
	const button = await restingBoxOf(close);
	expect(button.width).toBeCloseTo(closeSize, 0);
	expect(button.height).toBeCloseTo(closeSize, 0);
	const heading = await boxOf(title);
	const lineHeight = parseFloat(await styleOf(title, 'line-height'));
	// Within a pixel: the button sits on whole pixels, the line's middle may not.
	const offset = button.y + button.height / 2 - (heading.y + lineHeight / 2);
	expect(Math.abs(offset)).toBeLessThanOrEqual(1);
}

/** Checks `footer` is drawn as Dialog's: a 1 px border on top, over the surface colour. */
export async function expectFooterBand(page: Page, footer: Locator): Promise<void> {
	expect(await styleOf(footer, 'border-top-width')).toBe('1px');
	expect(await styleOf(footer, 'border-top-style')).toBe('solid');
	const box = await restingBoxOf(footer);
	// The footer's start: its buttons sit at its end.
	const painted = await pixelAt(page, box.x + 4, box.y + box.height / 2);
	expect(isNear(painted, await tokenRgb(page, '--surface'))).toBe(true);
}

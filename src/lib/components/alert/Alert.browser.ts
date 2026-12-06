/**
 * Browser tests of `Alert`, on its docs page: every variant has an icon, drawn in its tint's
 * colour with a contrast of 3:1 at least, so stacked alerts line up; the icon is centred on the
 * title's line, and a long word wraps inside the alert instead of running out of it.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	contrastOf,
	isNear,
	openDocsPage,
	tokenRgb,
	type Rgb,
	type Theme
} from '../../../test/browser.js';

test('the icon is centred on the title', async ({ page }) => {
	await openDocsPage(page, 'alert');
	const alerts = page.locator('[data-slot=alert]', { has: page.locator('[data-slot=alert-icon]') });
	const count = await alerts.count();
	expect(count).toBeGreaterThan(5);
	for (let index = 0; index < count; index++) {
		const alert = alerts.nth(index);
		const title = alert.locator('[data-slot=alert-title]');
		if ((await title.count()) === 0) continue;
		const icon = await boxOf(alert.locator('[data-slot=alert-icon] svg'));
		const line = await boxOf(title);
		expect(icon.y + icon.height / 2, `alert ${index}`).toBeCloseTo(line.y + line.height / 2, 0);
	}
});

test('a long word wraps inside the alert', async ({ page }) => {
	await openDocsPage(page, 'alert');
	const column = page.getByTestId('long-word');
	const alert = await boxOf(column.locator('[data-slot=alert]'));
	// max-w-xs: 20rem of 16 px.
	expect(alert.width).toBe(320);
	const description = await boxOf(column.locator('[data-slot=alert-description]'));
	// p-4: the text ends 16 px inside the alert's edge at the latest.
	expect(description.x + description.width).toBeLessThanOrEqual(alert.x + alert.width - 16);
	const overflows = await column
		.locator('[data-slot=alert-description]')
		.evaluate((element) => element.scrollWidth > element.clientWidth);
	expect(overflows).toBe(false);
});

/** The tint's colour token of each variant's icon. */
const iconTokens = {
	default: '--muted',
	info: '--info',
	success: '--success',
	warning: '--warning',
	error: '--danger',
	destructive: '--danger'
};

for (const theme of ['dark', 'light'] satisfies Theme[]) {
	test(`every variant's icon is drawn in its tint, the text lined up, ${theme}`, async ({
		page
	}) => {
		await openDocsPage(page, 'alert', theme);
		const section = page.locator('[data-slot=example-section]', {
			has: page.getByRole('heading', { name: 'Variants', exact: true })
		});
		const textStarts = new Set<number>();
		for (const [variant, token] of Object.entries(iconTokens)) {
			const alert = section.locator(`[data-slot=alert][data-variant=${variant}]`);
			const icon = alert.locator('[data-slot=alert-icon] svg');
			const colour = await icon.evaluate((element) => {
				const canvas = new OffscreenCanvas(1, 1);
				const context = canvas.getContext('2d');
				if (!context) throw new Error('no 2D canvas');
				context.fillStyle = getComputedStyle(element).color;
				context.fillRect(0, 0, 1, 1);
				return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)] as Rgb;
			});
			expect(isNear(colour, await tokenRgb(page, token), 1), variant).toBe(true);
			expect(await contrastOf(icon), variant).toBeGreaterThanOrEqual(3);
			textStarts.add((await boxOf(alert.locator('[data-slot=alert-title]'))).x);
		}
		expect(textStarts.size).toBe(1);
	});
}

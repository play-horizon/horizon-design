/**
 * Browser tests of `QrCode`, on its docs page: at every size, the quiet zone around the code is
 * 4 modules wide.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, openDocsPage } from '../../../test/browser.js';

for (const size of [96, 128, 160]) {
	test(`at ${size} px, the quiet zone is 4 modules`, async ({ page }) => {
		await openDocsPage(page, 'qr-code');
		const code = page.getByRole('img', { name: `QR code of example.com, ${size} px` });
		const frame = await boxOf(code);
		// The finder patterns reach the code's corners: the pattern's box is the code's.
		const pattern = await boxOf(code.locator('path'));
		// "https://example.com" (19 bytes, level L) is a version 2 code: 25 modules, so the frame
		// is 25 + 2 × 4 = 33 modules wide.
		const module = size / 33;
		expect(frame.width).toBe(size);
		expect(pattern.x - frame.x).toBeCloseTo(4 * module, 1);
		expect(pattern.y - frame.y).toBeCloseTo(4 * module, 1);
		expect(frame.x + frame.width - (pattern.x + pattern.width)).toBeCloseTo(4 * module, 1);
		expect(pattern.width).toBeCloseTo(25 * module, 1);
	});
}

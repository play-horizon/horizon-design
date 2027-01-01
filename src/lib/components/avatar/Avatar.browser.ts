/**
 * The Sizes card gives each size an image with initials to fall back on.
 * Measure what fills the disc once the browser has loaded the image or failed to.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, openDocsPage } from '../../../test/browser.js';

const diameters = [18, 24, 32, 40, 64];

for (const missing of [false, true]) {
	const content = missing ? 'initials after a 404' : 'a loaded image';
	test(`each avatar is filled by ${content}`, async ({ page }) => {
		if (missing) {
			await page.route('**/examples/icon.svg', (route) => route.fulfill({ status: 404 }));
		}
		await openDocsPage(page, 'avatar');
		const avatars = page.getByRole('img', { name: 'Skyline studio' });
		await expect(avatars).toHaveCount(diameters.length);
		for (const [index, diameter] of diameters.entries()) {
			const avatar = avatars.nth(index);
			const image = avatar.locator('img');
			const initials = avatar.getByText('SK', { exact: true });
			await expect(image).toHaveJSProperty('complete', true);
			if (missing) await expect(image).toHaveJSProperty('naturalWidth', 0);
			const visible = missing ? initials : image;
			await expect(visible).toBeVisible();
			await expect(missing ? image : initials).toBeHidden();

			const box = await boxOf(avatar);
			expect(box).toMatchObject({ width: diameter, height: diameter });
			expect(await boxOf(visible)).toEqual(box);
		}
	});
}

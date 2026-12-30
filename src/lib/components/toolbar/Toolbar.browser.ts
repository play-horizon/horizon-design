/**
 * Browser tests of `Toolbar`, on its docs page: a floating bar is an opaque capsule no larger than
 * its tools and their padding, a column is one tool wide, and a bar in a narrow panel wraps inside
 * it.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, styleOf } from '../../../test/browser.js';
import { tokenColour } from '../../../test/token.js';

for (const theme of ['dark', 'light'] as const) {
	test(`the capsules float over the view, ${theme}`, async ({ page }) => {
		await openDocsPage(page, 'toolbar', theme);
		const view = cardTitled(page, 'Over a view');
		const column = view.getByRole('toolbar', { name: 'View options' });
		const box = await boxOf(column);
		// A 26 px tool, 4 px of padding and a 1 px border on each side.
		expect(box.width).toBe(26 + 2 * (4 + 1));
		expect(await styleOf(column, 'background-color')).toBe(await tokenColour(page, '--raised'));
	});
}

test('a bar in a narrow panel wraps inside it', async ({ page }) => {
	await openDocsPage(page, 'toolbar');
	const bar = page.getByRole('toolbar', { name: 'Panel tools' });
	const box = await boxOf(bar);
	const tools = await bar.getByRole('button').all();
	expect(tools).toHaveLength(4);
	for (const tool of tools) {
		const { x, width } = await boxOf(tool);
		expect(x).toBeGreaterThanOrEqual(box.x);
		expect(x + width).toBeLessThanOrEqual(box.x + box.width);
	}
	expect(box.height).toBeGreaterThan(26);
});

/**
 * Browser tests of `AvatarStack`, on its docs page: at every size the avatars overlap by a share
 * of their size that leaves the initials clear of the next avatar's ring, the overflow chip is
 * drawn over the avatar before it, its text whole, and each avatar names its person in a tooltip
 * under the pointer.
 * @module
 */
import { expect, test, type Locator } from '@playwright/test';
import { boxOf, openDocsPage, pointTo } from '../../../test/browser.js';

/** The box of the text inside `element`, as laid out (not the element's own box). */
function textBoxOf(element: Locator) {
	return element.evaluate((node) => {
		const range = document.createRange();
		range.selectNodeContents(node);
		const { x, width } = range.getBoundingClientRect();
		return { x, width };
	});
}

// The avatars' diameters (18, 24, 32 px) less their overlaps (none, 2 and 4 px).
const steps = { xs: 18, sm: 22, md: 28 };

for (const [size, step] of Object.entries(steps)) {
	test(`at ${size}, the initials and the chip's text stay clear`, async ({ page }) => {
		await openDocsPage(page, 'avatar-stack');
		const stack = page.getByRole('group', { name: `Editing now (${size})` });
		const avatars = stack.locator('[data-slot=avatar]');
		const chip = stack.locator('[data-slot=avatar-stack-overflow]');
		await expect(avatars).toHaveCount(3);

		const boxes = [];
		for (let index = 0; index < 3; index++) boxes.push(await boxOf(avatars.nth(index)));
		const chipBox = await boxOf(chip);
		for (const [index, box] of [...boxes, chipBox].entries()) {
			if (index === 0) continue;
			expect(box.x - boxes[index - 1].x, `${size} #${index}`).toBeCloseTo(step, 1);
		}
		// The next avatar's 2 px ring starts 2 px before its box: the initials end before it.
		for (const index of boxes.keys()) {
			const next = index < 2 ? boxes[index + 1] : chipBox;
			const initials = await textBoxOf(avatars.nth(index).locator('[data-slot=avatar-fallback]'));
			expect(initials.x + initials.width, `${size} #${index}`).toBeLessThanOrEqual(next.x - 2);
		}

		// Where the chip overlaps the last avatar, the chip is the one drawn.
		const overlapX = (boxes[2].x + boxes[2].width + chipBox.x) / 2;
		const drawn = await page.evaluate(
			({ x, y }) => document.elementFromPoint(x, y)?.getAttribute('data-slot') ?? null,
			{ x: overlapX, y: chipBox.y + chipBox.height / 2 }
		);
		expect(drawn).toBe('avatar-stack-overflow');
		const text = await textBoxOf(chip);
		expect(text.x).toBeGreaterThanOrEqual(chipBox.x);
		expect(text.x + text.width).toBeLessThanOrEqual(chipBox.x + chipBox.width);
	});
}

test('a long overflow text fits in its chip', async ({ page }) => {
	await openDocsPage(page, 'avatar-stack');
	const chip = page
		.getByRole('group', { name: 'Members' })
		.locator('[data-slot=avatar-stack-overflow]');
	await expect(chip).toHaveText('3 more');
	const chipBox = await boxOf(chip);
	const text = await textBoxOf(chip);
	// The chip is rounded fully: its 6 px padding keeps the text inside the curved ends.
	expect(text.x - chipBox.x).toBeGreaterThanOrEqual(6);
	expect(chipBox.x + chipBox.width - (text.x + text.width)).toBeGreaterThanOrEqual(6);
});

test('an avatar names its person in a tooltip under the pointer', async ({ page }) => {
	await openDocsPage(page, 'avatar-stack');
	const stack = page.getByRole('group', { name: 'Editing now (md)' });
	await pointTo(stack.locator('[data-slot=avatar]').nth(1));
	await expect(page.getByRole('tooltip')).toHaveText('Kofi Owusu');
});

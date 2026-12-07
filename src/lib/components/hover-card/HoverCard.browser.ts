/**
 * Browser tests of `HoverCard`, on its docs page: the card grows from its trigger; a link of the
 * page's own as the trigger (`asTrigger`) stays a link, with its address and no tooltip, and opens
 * the card on hover and on keyboard focus, next to it.
 * @module
 */
import { expect, test } from '@playwright/test';
import { boxOf, cardTitled, openDocsPage, restingBoxOf, styleOf } from '../../../test/browser.js';

test('the card grows from its trigger', async ({ page }) => {
	await openDocsPage(page, 'hover-card');
	const trigger = cardTitled(page, 'On a button').getByRole('button', { name: 'Nova Studio' });
	await trigger.hover();
	const card = page.locator('[data-slot=hover-card-content][data-state=open]');
	await expect(card).toBeVisible();
	// Placed below its trigger, it grows from the middle of the trigger's bottom edge: Ark's 8 px
	// gap above its own top edge.
	const box = await restingBoxOf(card);
	const triggerBox = await boxOf(trigger);
	const [originX, originY] = (await styleOf(card, 'transform-origin')).split(' ').map(parseFloat);
	expect(originX).toBeCloseTo(triggerBox.x + triggerBox.width / 2 - box.x, 0);
	expect(originY).toBeCloseTo(-8, 0);
});

test('a link as the trigger stays a link and opens the card on hover and on focus', async ({
	page
}) => {
	await openDocsPage(page, 'hover-card');
	const link = cardTitled(page, 'On a link').getByRole('link', { name: 'Skyline Rush' });
	await expect(link).toHaveAttribute('href', /\/game-card$/);
	await expect(link).toHaveAttribute('data-slot', 'hover-card-trigger');
	await expect(link).not.toHaveAttribute('aria-describedby');
	const card = page.locator('[data-slot=hover-card-content]').filter({ hasText: 'Race across' });

	await link.hover();
	await expect(card).toHaveAttribute('data-state', 'open');
	// Placed on the link's right, its top level with the link's.
	const box = await restingBoxOf(card);
	const linkBox = await boxOf(link);
	expect(box.x).toBeGreaterThan(linkBox.x + linkBox.width);
	expect(box.y).toBeCloseTo(linkBox.y, 0);
	await expect(page.getByRole('tooltip')).toHaveCount(0);
	await page.mouse.move(0, 0);
	await expect(card).toBeHidden();

	// The keyboard reaches it from the element before it in the tab order.
	await link.evaluate((element) => {
		const before = document.createElement('button');
		before.textContent = 'Before';
		element.before(before);
		before.focus();
	});
	await page.keyboard.press('Tab');
	await expect(link).toBeFocused();
	await expect(card).toHaveAttribute('data-state', 'open');
	await expect(page.getByRole('tooltip')).toHaveCount(0);
	await page.keyboard.press('Shift+Tab');
	await expect(card).toBeHidden();
});

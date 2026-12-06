/**
 * Browser tests of `HoverCard`, on its docs page: the card grows from its trigger.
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

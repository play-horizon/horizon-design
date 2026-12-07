/**
 * Browser tests of `HoverCard`, on its docs page: the card grows from its trigger; a link of the
 * page's own as the trigger (`asTrigger`) stays a link, with its address and no tooltip, and opens
 * the card on hover and on keyboard focus, next to it, never on the focus a tap gives (on the
 * page's fake clock); a row of links sharing one card (`HoverCardGroup`) places it by the link the
 * pointer is on, moving it from one to the next.
 * @module
 */
import { expect, test, type Locator } from '@playwright/test';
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

test.describe('under a touchscreen', () => {
	test.use({ hasTouch: true });

	test("a tap's focus doesn't open the card, the keyboard's does", async ({ page }) => {
		await openDocsPage(page, 'hover-card');
		const link = cardTitled(page, 'On a link').getByRole('link', { name: 'Skyline Rush' });
		const card = page.locator('[data-slot=hover-card-content]').filter({ hasText: 'Race across' });
		// The tap focuses the link and stays on the page; the card's delays run on the page's clock.
		await link.evaluate((element) => {
			element.addEventListener('click', (event) => event.preventDefault());
			const before = document.createElement('button');
			before.textContent = 'Before';
			element.before(before);
		});
		await page.clock.install();

		await link.tap();
		await expect(link).toBeFocused();
		expect(await link.evaluate((element) => element.matches(':focus-visible'))).toBe(false);
		// Far past the card's delays (500 ms to open).
		await page.clock.runFor(5000);
		await expect(link).toHaveAttribute('data-state', 'closed');
		await expect(card).toBeHidden();

		await page.getByRole('button', { name: 'Before' }).focus();
		await page.keyboard.press('Tab');
		await expect(link).toBeFocused();
		await page.clock.runFor(500);
		await expect(card).toHaveAttribute('data-state', 'open');
	});
});

/**
 * Expects `card` placed `bottom-start` of `link`: along its start edge, 8 px below it (Ark's gap),
 * or 8 px above it when the viewport has no room below.
 */
async function expectAlongStart(card: Locator, link: Locator): Promise<void> {
	const box = await restingBoxOf(card);
	const linkBox = await boxOf(link);
	expect(box.x).toBeCloseTo(linkBox.x, 0);
	const below = Math.abs(box.y - (linkBox.y + linkBox.height + 8));
	const above = Math.abs(box.y + box.height - (linkBox.y - 8));
	expect(Math.min(below, above)).toBeLessThan(0.5);
}

test('a row of links shares one card, placed by the link the pointer is on', async ({ page }) => {
	await openDocsPage(page, 'hover-card');
	const row = cardTitled(page, 'Shared by many triggers');
	const links = row.getByRole('link');
	await expect(links).toHaveCount(3);
	const card = page.locator('[data-slot=hover-card-content]').filter({ hasText: 'Frost Line' });

	await links.nth(1).hover();
	await expect(card).toHaveAttribute('data-state', 'open');
	await expect(links.nth(1)).toHaveAttribute('data-current', '');
	await expectAlongStart(card, links.nth(1));
	const cardId = await card.getAttribute('id');

	await links.nth(2).hover();
	const moved = page.locator('[data-slot=hover-card-content]').filter({ hasText: 'Deep Woods' });
	await expect(moved).toHaveAttribute('data-state', 'open');
	await expect(links.nth(2)).toHaveAttribute('data-current', '');
	// The same card, with the next link's content.
	await expect(moved).toHaveAttribute('id', cardId ?? '');
	await expectAlongStart(moved, links.nth(2));

	await page.mouse.move(0, 0);
	await expect(moved).toBeHidden();
});

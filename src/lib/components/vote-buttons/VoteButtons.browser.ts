/**
 * Browser tests of `VoteButtons`, on its docs page: a vote doesn't change the buttons' size; the
 * track is an `md` control high, its buttons inset by its border and padding and rounded
 * concentrically with it; the track is sunken and the voted button raised on it as a surface, the
 * look of every segmented track; and the keyboard draws the kit's control ring on a button, with
 * its tooltip.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	colourRgb,
	hasControlRing,
	isNear,
	openDocsPage,
	styleOf,
	tokenRgb
} from '../../../test/browser.js';

test('the buttons keep their size whatever the vote', async ({ page }) => {
	await openDocsPage(page, 'vote-buttons');
	// The card shows the same counts with no vote, an up vote and a down vote.
	const groups = cardTitled(page, 'Votes').locator('[data-slot=vote-buttons]');
	await expect(groups).toHaveCount(3);
	const boxes = await Promise.all(
		[0, 1, 2].map(async (index) => {
			const group = groups.nth(index);
			const buttons = group.getByRole('button');
			return {
				group: await boxOf(group),
				up: await boxOf(buttons.nth(0)),
				down: await boxOf(buttons.nth(1))
			};
		})
	);
	const [none, up, down] = boxes;
	for (const [name, voted] of [
		['up', up],
		['down', down]
	] as const) {
		expect(voted.group.width, name).toBe(none.group.width);
		expect(voted.up.width, name).toBe(none.up.width);
		expect(voted.down.width, name).toBe(none.down.width);
	}
});

test('the track is an md control high, the buttons inset and concentric in it', async ({
	page
}) => {
	await openDocsPage(page, 'vote-buttons');
	const group = cardTitled(page, 'Votes').locator('[data-slot=vote-buttons]').first();
	const trackBox = await boxOf(group);
	expect(trackBox.height).toBe(30);
	// Inside the track's 1 px border and 3 px padding, its 10 px radius less those 4 px.
	const up = group.getByRole('button').first();
	const box = await boxOf(up);
	expect(box.x - trackBox.x).toBeCloseTo(4, 2);
	expect(box.y - trackBox.y).toBeCloseTo(4, 2);
	expect(box.height).toBe(22);
	expect(await styleOf(up, 'border-top-left-radius')).toBe('6px');
});

test("the count's reserved width isn't read as part of the button's name", async ({ page }) => {
	await openDocsPage(page, 'vote-buttons');
	const group = cardTitled(page, 'Votes').locator('[data-slot=vote-buttons]').first();
	await expect(group.getByRole('button').first()).toHaveAccessibleName('Vote up 4.2k');
});

test('a sunken track, the vote raised as a surface, the control ring', async ({ page }) => {
	await openDocsPage(page, 'vote-buttons');
	// The second group of the card holds an up vote.
	const group = cardTitled(page, 'Votes').locator('[data-slot=vote-buttons]').nth(1);
	const fill = async (element: typeof group) =>
		colourRgb(page, await styleOf(element, 'background-color'));
	const up = group.getByRole('button', { name: 'Vote up 4.2k' });
	expect(isNear(await fill(group), await tokenRgb(page, '--sunken'))).toBe(true);
	expect(isNear(await fill(up), await tokenRgb(page, '--surface'))).toBe(true);

	await up.focus();
	await page.keyboard.press('Tab');
	await page.keyboard.press('Shift+Tab');
	await expect(up).toBeFocused();
	expect(await hasControlRing(up)).toBe(true);
	await expect(page.getByRole('tooltip', { name: 'Vote up' })).toBeVisible();
});

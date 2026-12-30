/**
 * Browser tests of `VoteButtons`, on its docs page: a vote doesn't change the buttons' size; the
 * track is an `md` control high, its buttons inset by its border and padding and rounded
 * concentrically with it; the track is sunken and the voted button raised on it as a surface, the
 * look of every segmented track; and the keyboard draws the kit's control ring on a button, with
 * its tooltip; and the track is as wide and as high as its buttons in a flex row, a flex column or a
 * grid that would stretch it, unless its classes say otherwise. The floating look is as high as an
 * `xl` button, its vote in the accent, under the pointer too, and its line between the two buttons in
 * either direction of reading.
 * @module
 */
import { expect, test } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	colourRgb,
	hasControlRing,
	insetsOf,
	isNear,
	layOutStretching,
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

test('over a picture, a pill as high as an xl button, the vote in the accent', async ({ page }) => {
	await openDocsPage(page, 'vote-buttons');
	const card = page.getByTestId('floating');
	const votes = card.locator('[data-slot=vote-buttons]');
	const play = await boxOf(card.getByRole('button', { name: 'Play' }));
	const unvoted = await boxOf(votes.nth(0));
	const voted = await boxOf(votes.nth(1));
	expect(play.height).toBe(52);
	expect(unvoted.height).toBe(52);
	expect(voted.width).toBe(unvoted.width);
	const up = votes.nth(1).getByRole('button', { name: 'Vote up 4.2k' });
	const accent = await tokenRgb(page, '--primary-strong');
	expect(isNear(await colourRgb(page, await styleOf(up, 'color')), accent)).toBe(true);
	await up.hover();
	// Past the change of colour, had there been one.
	await up.evaluate((button) =>
		Promise.all(button.getAnimations().map((animation) => animation.finished))
	);
	expect(isNear(await colourRgb(page, await styleOf(up, 'color')), accent)).toBe(true);
});

test('over a picture, the line is between the two votes in a right-to-left page', async ({
	page
}) => {
	await openDocsPage(page, 'vote-buttons');
	const votes = page.getByTestId('floating').locator('[data-slot=vote-buttons]').first();
	await votes.evaluate((group) => group.setAttribute('dir', 'rtl'));
	const down = votes.getByRole('button', { name: 'Vote down 310' });
	// The down button is on the left, the line on its right edge.
	expect(await down.evaluate((button) => getComputedStyle(button, '::before').right)).toBe('0px');
});

test('the track is as wide and as high as its buttons, whatever stretches it', async ({ page }) => {
	await openDocsPage(page, 'vote-buttons');
	const column = page.getByTestId('column');
	const [natural, stretched] = [0, 1].map((nth) =>
		column.locator('[data-slot=vote-buttons]').nth(nth)
	);
	const buttons = natural.getByRole('button');
	for (const layout of ['row', 'column', 'grid'] as const) {
		await layOutStretching(column, layout);
		// The track's border and padding, 1 + 3 px, then the 22 px high buttons.
		const around = await insetsOf(natural, buttons.first(), buttons.last());
		for (const side of ['left', 'top', 'right', 'bottom'] as const) {
			expect(around[side], `${layout}, ${side}`).toBeCloseTo(4, 1);
		}
		expect((await boxOf(natural)).height, layout).toBe(30);
	}
	expect((await boxOf(stretched)).width).toBe(320);
});

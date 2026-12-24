/**
 * Browser tests of `Switch`, on its docs page: at every size the thumb sits the same distance
 * from the track's edges on, off, top and bottom, and an icon on it is centred; an invalid
 * switch's track edge is danger (and its checked track); a label that wraps keeps its line
 * height, with the track centred on its first line, in the regular weight, and a
 * description sits under it; under the pointer, a
 * 2 px rim in the stronger border colour rings the track; a switch alone under the touch density
 * (on itself) is a 48 px target, its track and its focus ring unchanged.
 * @module
 */
import { expect, test, type Locator } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	focusRingOf,
	openDocsPage,
	styleOf,
	undersizedTargets
} from '../../../test/browser.js';
import { tokenColour } from '../../../test/token.js';

const sizes = ['sm', 'md', 'lg', 'xl'];

/** The switches under `scope` whose label is exactly `label`. */
function switchNamed(scope: Locator, label: string): Locator {
	return scope.locator('[data-slot=switch]', {
		has: scope.page().getByText(label, { exact: true })
	});
}

test('the thumb is centred, and its on and off positions mirror each other', async ({ page }) => {
	await openDocsPage(page, 'switch');
	const card = cardTitled(page, 'Default');
	for (const [index, size] of sizes.entries()) {
		const off = switchNamed(card, 'Off').nth(index);
		const on = switchNamed(card, 'On').nth(index);
		const offTrack = await boxOf(off.locator('[data-part=control]'));
		const offThumb = await boxOf(off.locator('[data-part=thumb]'));
		const onTrack = await boxOf(on.locator('[data-part=control]'));
		const onThumb = await boxOf(on.locator('[data-part=thumb]'));

		const gap = offThumb.x - offTrack.x;
		expect(gap, size).toBeGreaterThan(0);
		expect(offThumb.y - offTrack.y, size).toBeCloseTo(gap, 1);
		expect(offTrack.y + offTrack.height - (offThumb.y + offThumb.height), size).toBeCloseTo(gap, 1);
		expect(onTrack.x + onTrack.width - (onThumb.x + onThumb.width), size).toBeCloseTo(gap, 1);
		expect(onThumb.y - onTrack.y, size).toBeCloseTo(gap, 1);
	}
});

test('an icon on the thumb is centred in it', async ({ page }) => {
	await openDocsPage(page, 'switch');
	const card = cardTitled(page, 'Default');
	for (const [index, size] of sizes.entries()) {
		const icons = switchNamed(card, 'Icons, on').nth(index);
		const thumb = await boxOf(icons.locator('[data-part=thumb]'));
		const icon = await boxOf(icons.locator('[data-part=thumb] svg').first());
		expect(icon.x + icon.width / 2, size).toBeCloseTo(thumb.x + thumb.width / 2, 1);
		expect(icon.y + icon.height / 2, size).toBeCloseTo(thumb.y + thumb.height / 2, 1);
	}
});

test('an invalid switch has a danger edge, and a danger track when on', async ({ page }) => {
	await openDocsPage(page, 'switch');
	const card = cardTitled(page, 'Invalid and long labels');
	const danger = await tokenColour(page, '--danger');
	for (const [index, size] of sizes.entries()) {
		const off = switchNamed(card, 'Invalid').nth(index).locator('[data-part=control]');
		expect(await styleOf(off, 'border-top-color'), size).toBe(danger);
		const on = switchNamed(card, 'Invalid, on').nth(index).locator('[data-part=control]');
		expect(await styleOf(on, 'border-top-color'), size).toBe(danger);
		expect(await styleOf(on, 'background-color'), size).toBe(danger);
	}
});

test('a wrapping label keeps its line height, the track on its first line', async ({ page }) => {
	await openDocsPage(page, 'switch');
	const card = cardTitled(page, 'Invalid and long labels');
	// Each size's label line height, in pixels: its text size times its line height.
	const lineHeights = [11.5 * 1.4, 12.5 * 1.45, 13 * 1.45, 16 * 1.4];
	for (const [index, size] of sizes.entries()) {
		const root = switchNamed(card, 'Show my online status to the players I follow').nth(index);
		const label = root.locator('[data-part=label]');
		const labelBox = await boxOf(label);
		const lineHeight = lineHeights[index] ?? 0;
		expect(Number.parseFloat(await styleOf(label, 'line-height')), size).toBeCloseTo(lineHeight, 2);
		expect(labelBox.height, size).toBeGreaterThanOrEqual(2 * lineHeight - 0.5);
		const track = await boxOf(root.locator('[data-part=control]'));
		expect(track.y + track.height / 2, size).toBeCloseTo(labelBox.y + lineHeight / 2, 0);
	}
});

test('under the pointer, a 2 px rim in the stronger border colour rings the track', async ({
	page
}) => {
	await openDocsPage(page, 'switch');
	const control = cardTitled(page, 'Alone').locator('[data-part=control]');
	expect(await styleOf(control, 'box-shadow')).toBe('none');
	await control.hover();
	const strong = await tokenColour(page, '--border-strong');
	expect(await styleOf(control, 'box-shadow')).toContain(`${strong} 0px 0px 0px 2px`);
});

test('the label is in the regular weight of an option', async ({ page }) => {
	await openDocsPage(page, 'switch');
	const label = cardTitled(page, 'Default').locator('[data-part=label]').first();
	expect(await styleOf(label, 'font-weight')).toBe('400');
});

test('a description sits under the label, on its left edge', async ({ page }) => {
	await openDocsPage(page, 'switch');
	const example = cardTitled(page, 'Described').locator('[data-slot=switch]');
	const label = await boxOf(example.locator('[data-part=label]'));
	const description = await boxOf(example.locator('[data-slot=switch-description]'));
	const track = await boxOf(example.locator('[data-part=control]'));
	expect(description.x).toBe(label.x);
	// `gap-0.5`: 2 px under the label.
	expect(description.y).toBeCloseTo(label.y + label.height + 2, 1);
	// The track stays on the label's first line.
	expect(track.y + track.height / 2).toBeCloseTo(label.y + label.height / 2, 0);
	await expect(example.getByRole('switch')).toHaveAccessibleName('Show my online status');
	await expect(example.getByRole('switch')).toHaveAccessibleDescription(
		'Only the players you follow, and who follow you, see it.'
	);
});

test('a switch alone under the touch density is a 48 px target, its track and ring unchanged', async ({
	page
}) => {
	await openDocsPage(page, 'switch');
	const alone = cardTitled(page, 'Alone');
	const card = cardTitled(page, 'A 48 px target');
	// Without the density, the same switch alone is smaller than 48 px.
	expect(await undersizedTargets(alone)).not.toEqual([]);
	expect(await undersizedTargets(card)).toEqual([]);
	// The track keeps its `md` size, 30 × 17 px, and the keyboard's ring is drawn around it, not
	// around the 48 px hit area.
	const track = card.locator('[data-part=control]');
	const box = await boxOf(track);
	expect([box.width, box.height]).toEqual([30, 17]);
	await alone.getByRole('switch').focus();
	await page.keyboard.press('Tab');
	await expect(card.getByRole('switch')).toBeFocused();
	expect(await focusRingOf(track)).toBe('control');
	expect(await styleOf(track, 'width')).toBe('30px');
});

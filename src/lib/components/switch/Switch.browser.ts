/**
 * Browser tests of `Switch`, on its docs page: at every size the thumb sits the same distance
 * from the track's edges on, off, top and bottom, and an icon on it is centred; an invalid
 * switch's track edge is danger (and its checked track); a label that wraps keeps its line
 * height, with the track centred on its first line, in the regular weight; under the pointer, a
 * 2 px rim in the stronger border colour rings the track; a switch alone under the touch density
 * (on itself) is a 48 px target, its track and its focus ring unchanged; under the tv density its
 * track, thumb and icons grow with the root font size, still 48 px targets, where the touch
 * density keeps them in pixels.
 * @module
 */
import { expect, test, type Locator } from '@playwright/test';
import {
	boxOf,
	cardTitled,
	focusRingOf,
	openDocsPage,
	restingBoxOf,
	styleOf,
	undersizedTargets,
	useDensity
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

/**
 * Each size's track (width × height), thumb and icon at a 32 px root font size under the tv
 * density, where a `--control-pixel` is a 16th of a rem, 2 px: twice the pixel sizes, a track of
 * 24 × 14, 30 × 17, 36 × 20 and 52 × 28, its 2 px border, a thumb of its height less both borders
 * (10, 13, 16 and 24) and an icon of 60 % of the thumb, rounded (6, 8, 10 and 14).
 */
const tvSizes = [
	{ size: 'sm', track: [48, 28], thumb: 20, icon: 12 },
	{ size: 'md', track: [60, 34], thumb: 26, icon: 16 },
	{ size: 'lg', track: [72, 40], thumb: 32, icon: 20 },
	{ size: 'xl', track: [104, 56], thumb: 48, icon: 28 }
];

test('under the tv density the switch grows with the root font size, a 48 px target', async ({
	page
}) => {
	// A 1080p window, as a TV app lays itself out: at a 32 px root font size it is 60 rem wide, so
	// the docs site keeps its wide layout (below its `md` breakpoint, 48 rem, it would lay the page
	// out again under the measures).
	await page.setViewportSize({ width: 1920, height: 1080 });
	await openDocsPage(page, 'switch');
	const card = cardTitled(page, 'Default');
	await useDensity(page, 'tv', 32);
	for (const [index, { size, track, thumb, icon }] of tvSizes.entries()) {
		const on = switchNamed(card, 'Icons, on').nth(index);
		// The thumb, on, slides to the new end of its travel first.
		const thumbBox = await restingBoxOf(on.locator('[data-part=thumb]'));
		const trackBox = await boxOf(on.locator('[data-part=control]'));
		expect([trackBox.width, trackBox.height], size).toEqual(track);
		expect([thumbBox.width, thumbBox.height], size).toEqual([thumb, thumb]);
		const iconBox = await boxOf(on.locator('[data-part=thumb] svg').first());
		expect([iconBox.width, iconBox.height], size).toEqual([icon, icon]);
		// The thumb, on, keeps the border's 4 px gap to the track's end, as to its top.
		expect(trackBox.x + trackBox.width - (thumbBox.x + thumbBox.width), size).toBeCloseTo(4, 1);
		expect(thumbBox.y - trackBox.y, size).toBeCloseTo(4, 1);
	}
	expect(await undersizedTargets(card)).toEqual([]);

	// The touch density keeps the pixel sizes: `lg`'s track is 36 × 20 px whatever the root font size.
	await useDensity(page, 'touch', 32);
	const lg = await boxOf(switchNamed(card, 'Icons, on').nth(2).locator('[data-part=control]'));
	expect([lg.width, lg.height]).toEqual([36, 20]);
});

test('under the tv density at the browser root font size, the switch keeps its pixel sizes', async ({
	page
}) => {
	await openDocsPage(page, 'switch');
	const card = cardTitled(page, 'Default');
	await useDensity(page, 'tv');
	const track = await boxOf(switchNamed(card, 'Off').nth(2).locator('[data-part=control]'));
	expect([track.width, track.height]).toEqual([36, 20]);
	expect(await undersizedTargets(card)).toEqual([]);
});

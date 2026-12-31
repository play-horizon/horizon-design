/**
 * Browser tests of `PropertyGrid`, on its docs page, in both themes: every line is at least a small
 * control high (26 px), 48 px under the touch density; the labels and the values share two
 * columns, a nested field's label indented by 0.75 rem; a vector's three fields go under their label in a grid too narrow for "-1234.567" beside it, a number still cut shows whole in its title, and the checkboxes of a struct go under theirs in a narrower one; a lone checkbox is at its line's end; a colour's field is as high as a number's;
 * the labels keep 4.5:1; a field has a border
 * only under the pointer and the focus; a slider reports each value it passes through, then the last; a field's tooltip shows its description under the pointer, after the
 * label when it is cut short, kept as the tooltip closes, and while its editor holds the keyboard's
 * focus, which draws the field ring; a committed change reaches the app with its path, and so does
 * each value a drag passes through, which the page writes back into the grid's value, a number's
 * name dragged too; a row's marks sit at its right end, can outline it with the rows nested under
 * it, and leave the other rows as they are; and removing the row that holds the focus gives it to the
 * next one, with no error.
 * @module
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
	boxOf,
	contrastOf,
	dragScrubber,
	focusRingOf,
	openDocsPage,
	pointTo,
	styleOf,
	useTouchDensity,
	type Theme
} from '../../../test/browser.js';

/** The line (the label and the editor) of the field labelled `label`, in `component`'s grid. */
function line(page: Page, component: string, label: string) {
	return page
		.locator('section', { has: page.getByRole('heading', { name: component, exact: true }) })
		.locator('[data-slot=property-line]', {
			has: page.locator('[data-slot=property-label]', { hasText: new RegExp(`^${label}$`) })
		});
}

/** Makes the grid that `line` is in `width` pixels wide. */
function narrowGrid(line: Locator, width: number) {
	return line.evaluate((element, pixels) => {
		element.closest<HTMLElement>('[data-slot=property-grid]')!.style.width = `${pixels}px`;
	}, width);
}

/** The tooltip on screen. */
function openTooltip(page: Page) {
	return page.locator('[data-slot=tooltip-content][data-state=open]');
}

for (const theme of ['dark', 'light'] as Theme[]) {
	test(`every line is a control high, 48 px under the touch density (${theme})`, async ({
		page
	}) => {
		await openDocsPage(page, 'property-grid', theme);
		const lines = page.locator('[data-slot=property-line]');
		const count = await lines.count();
		expect(count).toBeGreaterThan(20);
		for (const line of await lines.all()) {
			expect((await boxOf(line)).height).toBeGreaterThanOrEqual(26);
		}
		await useTouchDensity(page);
		for (const line of await lines.all()) {
			expect((await boxOf(line)).height).toBeGreaterThanOrEqual(48);
		}
	});

	test(`the labels keep 4.5:1 (${theme})`, async ({ page }) => {
		await openDocsPage(page, 'property-grid', theme);
		for (const label of await page.locator('[data-slot=property-label]').all()) {
			expect(await contrastOf(label)).toBeGreaterThanOrEqual(4.5);
		}
	});
}

test('labels and values share two columns, a nested label indented one step', async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const shape = await boxOf(line(page, 'Body', 'Shape').locator('[data-slot=property-label]'));
	const halfExtents = await boxOf(
		line(page, 'Body', 'Half extents').locator('[data-slot=property-label]')
	);
	// 0.75 rem, at the default 16 px root font size.
	expect(halfExtents.x - shape.x).toBe(12);
	const mass = await boxOf(line(page, 'Body', 'Mass').locator('[data-field-frame]'));
	const motion = await boxOf(line(page, 'Body', 'Motion').getByRole('combobox'));
	expect(mass.x).toBe(motion.x);
	expect(mass.width).toBe(motion.width);
});

for (const { width, isUnder } of [
	// 27 rem, the narrowest grid with the fields beside their label, just under it, then one whose
	// whole width is barely enough.
	{ width: 432, isUnder: false },
	{ width: 431, isUnder: true },
	{ width: 256, isUnder: true }
]) {
	test(`a vector shows -1234.567 whole in each field in a grid of ${width} px`, async ({
		page
	}) => {
		await openDocsPage(page, 'property-grid');
		const row = line(page, 'Placement', 'Position');
		await narrowGrid(row, width);
		const fields = row.getByRole('spinbutton');
		await expect(fields).toHaveCount(3);
		for (const field of await fields.all()) {
			await field.fill('-1234.567');
			await field.press('Enter');
			await expect(field).toHaveValue('-1234.567');
			expect(await field.evaluate((input) => input.scrollWidth - input.clientWidth)).toBe(0);
		}
		const label = await boxOf(row.locator('[data-slot=property-label]'));
		const frames = await Promise.all(
			(await row.locator('[data-field-frame]').all()).map((frame) => boxOf(frame))
		);
		expect(frames.map((frame) => frame.y)).toEqual(Array(3).fill(frames[0].y));
		expect(frames[0].y >= label.y + label.height).toBe(isUnder);
	});
}

test('a number its field cuts shows whole in its title', async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const row = line(page, 'Placement', 'Position');
	await narrowGrid(row, 200);
	const field = row.getByRole('spinbutton').first();
	await field.fill('-12345.678');
	await field.press('Enter');
	await field.blur();
	await pointTo(field);
	await expect(field).toHaveAttribute('title', '-12345.678');
	await field.fill('5');
	await field.press('Enter');
	await page.mouse.move(0, 0);
	await pointTo(field);
	await expect(field).not.toHaveAttribute('title');
});

test("a checkbox is at its line's end, and its label isn't cut in a narrow grid", async ({
	page
}) => {
	await openDocsPage(page, 'property-grid');
	const enabled = line(page, 'Lamp', 'Enabled');
	const checkbox = enabled.locator('[data-slot=checkbox]');
	const row = await boxOf(enabled);
	const box = await boxOf(checkbox);
	expect(box.x + box.width).toBeCloseTo(row.x + row.width, 1);
	// Its label's room: a line of 100 px, less the 14 px checkbox and the 8 px gap.
	await narrowGrid(enabled, 100);
	const label = enabled.locator('[data-slot=property-label]');
	expect(await label.evaluate((text) => text.scrollWidth - text.clientWidth)).toBe(0);
	// Under the touch density, the checkbox is at the end of its 48 px target.
	await useTouchDensity(page);
	const narrowRow = await boxOf(enabled);
	const drawn = await boxOf(checkbox.locator('[data-part=control]'));
	expect(drawn.x + drawn.width).toBeCloseTo(narrowRow.x + narrowRow.width, 1);
});

test('checkboxes on a row share it as a vector does, and go under a narrow label', async ({
	page
}) => {
	await openDocsPage(page, 'property-grid');
	const locked = line(page, 'Body', 'Locked position');
	const position = line(page, 'Placement', 'Position');
	// Wide enough for the vector's fields to be beside their label too.
	await narrowGrid(locked, 440);
	await narrowGrid(position, 440);
	const fields = position.locator('[data-field-frame]');
	const left = async (locator: Locator) => (await boxOf(locator)).x;
	for (const axis of [0, 1, 2]) {
		expect(await left(locked.locator('[data-slot=checkbox]').nth(axis))).toBeCloseTo(
			await left(fields.nth(axis)),
			0
		);
	}
	// A label as wide as its third or wider stays away from the next checkbox: 8 px of its own and the 4 px gap.
	const [first, second] = [0, 1].map((axis) => locked.locator('[data-slot=checkbox]').nth(axis));
	await first.locator('[data-part=label]').evaluate((text) => (text.textContent = 'Sideways too'));
	const firstBox = await boxOf(first);
	expect((await left(second)) - (firstBox.x + firstBox.width)).toBeCloseTo(12, 0);
	const label = locked.locator('[data-slot=property-label]');
	const checkbox = locked.locator('[data-slot=checkbox]').first();
	expect((await boxOf(checkbox)).x).toBeGreaterThan((await boxOf(label)).x);
	await narrowGrid(locked, 200);
	const { y, height } = await boxOf(label);
	expect((await boxOf(checkbox)).y).toBeGreaterThanOrEqual(y + height);
});

test("a colour's field and button are as high as a number's field", async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const intensity = await boxOf(line(page, 'Lamp', 'Intensity').locator('[data-field-frame]'));
	expect(intensity.height).toBe(26);
	const colour = line(page, 'Lamp', 'Colour');
	for (const part of ['[data-slot=color-picker-hex]', '[data-part=trigger]']) {
		expect((await boxOf(colour.locator(part))).height).toBe(26);
	}
});

test('removing the row that holds the focus raises no error', async ({ page }) => {
	const errors: Error[] = [];
	page.on('pageerror', (error) => errors.push(error));
	await openDocsPage(page, 'property-grid');
	const remove = page.getByRole('button', { name: /^Remove \d from Tags$/ });
	const count = await remove.count();
	expect(count).toBeGreaterThan(1);
	await remove.last().focus();
	await page.keyboard.press('Enter');
	await expect(remove).toHaveCount(count - 1);
	await expect(remove.last()).toBeFocused();
	expect(errors).toEqual([]);
});

test("a field's tooltip shows its description under the pointer", async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	await pointTo(line(page, 'Lamp', 'Intensity').locator('[data-slot=property-label]'));
	const tooltip = openTooltip(page);
	await expect(tooltip).toHaveText('How bright the lamp is.');
	await expect(tooltip).toBeInViewport();
});

test('the tooltip of a label cut short starts with the label', async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const label = line(page, 'Spawner', 'Most copies').locator('[data-slot=property-label]');
	// Three eighths of 140 px hold "Most copies" in no font.
	await page
		.locator('[data-slot=property-grid]')
		.last()
		.evaluate((element) => (element.style.width = '140px'));
	await pointTo(label);
	const tooltip = openTooltip(page);
	await expect(tooltip).toHaveText(/^Most copies /);
	// It keeps the label as it fades out, held here at its start.
	await page.addStyleTag({
		content: '[data-slot=tooltip-content] { animation-duration: 1000s !important; }'
	});
	await page.mouse.move(0, 0);
	const closing = page.locator('[data-slot=tooltip-content][data-state=closed]');
	await expect(closing).toHaveText(/^Most copies /);
});

test('a label with nothing more to say shows no tooltip, even from one that does', async ({
	page
}) => {
	await openDocsPage(page, 'property-grid');
	const tooltip = openTooltip(page);
	await pointTo(line(page, 'Body', 'Bounce').locator('[data-slot=property-label]'));
	await expect(tooltip).toHaveText("How much of the body's speed a bounce keeps.");
	await pointTo(line(page, 'Body', 'Friction').locator('[data-slot=property-label]'));
	await expect(tooltip).toHaveCount(0);
	// The one that opens next is the first since: nothing opened in between.
	await expect(page.locator('[data-slot=tooltip-content]')).toHaveCount(1);
});

test("the keyboard's focus on an editor shows the tooltip and the field ring", async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const name = line(page, 'Spawner', 'Name').getByRole('textbox', { name: 'Name' });
	await line(page, 'Spawner', 'Most copies').getByRole('slider').focus();
	await page.keyboard.press('Shift+Tab');
	await expect(name).toBeFocused();
	await expect(openTooltip(page)).toHaveText('The name shown in the hierarchy.');
	await expect(openTooltip(page)).toBeInViewport();
	const frame = line(page, 'Spawner', 'Name').locator('[data-field-frame]');
	await expect.poll(() => focusRingOf(frame)).toBe('field');
});

test('a committed change reaches the app with its path', async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const mass = line(page, 'Body', 'Mass').getByRole('spinbutton');
	await mass.fill('4');
	await mass.press('Enter');
	await expect(page.locator('[data-slot=property-grid-change]')).toHaveText('Body.mass = 4');
});

test('dragging a letter reports the value on the way, then once let go', async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const letter = line(page, 'Placement', 'Scale')
		.locator('[data-slot=number-field-scrubber]')
		.first();
	const change = page.locator('[data-slot=property-grid-change]');
	// Three steps of 0.1, from 1.
	await dragScrubber(page, letter, 3);
	await expect(change).toHaveText('Changing Placement.scale.x = 1.3');
	await page.mouse.up();
	await expect(change).toHaveText('Placement.scale.x = 1.3');
});

test('dragging a slider reports the value on the way, then once let go', async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const bounce = line(page, 'Body', 'Bounce');
	const change = page.locator('[data-slot=property-grid-change]');
	await pointTo(bounce.getByRole('slider'));
	const track = await boxOf(bounce.locator('[data-part=track]'));
	await page.mouse.down();
	await page.mouse.move(track.x + track.width + 40, track.y);
	await expect(change).toHaveText('Changing Body.bounce = 1');
	await expect(bounce.getByRole('spinbutton')).toHaveValue('1');
	await page.mouse.up();
	await expect(change).toHaveText('Body.bounce = 1');
});

test('a field has a border only under the pointer and the focus', async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const field = line(page, 'Body', 'Mass').locator('[data-field-frame]');
	await expect(field).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
	await pointTo(field);
	await expect(field).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
	await page.mouse.move(0, 0);
	await expect(field).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
	await field.getByRole('spinbutton').focus();
	await expect(field).not.toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
});

test('a letter let go where it began leaves no change under way', async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const letter = line(page, 'Placement', 'Scale')
		.locator('[data-slot=number-field-scrubber]')
		.first();
	const change = page.locator('[data-slot=property-grid-change]');
	await dragScrubber(page, letter, 1);
	await expect(change).toHaveText('Changing Placement.scale.x = 1.1');
	await page.evaluate(() =>
		document.dispatchEvent(new MouseEvent('mousemove', { movementX: -4, bubbles: true }))
	);
	await expect(change).toHaveText('Changing Placement.scale.x = 1');
	await page.mouse.up();
	await expect(change).toHaveText('Placement.scale.x = 1');
});

test("dragging a number's name scrubs it, and reports it as a letter does", async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const row = line(page, 'Body', 'Mass');
	const name = row.locator('[data-slot=property-label]');
	const mass = row.getByRole('spinbutton');
	const change = page.locator('[data-slot=property-grid-change]');
	await mass.fill('4');
	await mass.press('Enter');
	await mass.blur();
	// Three steps of 0.1, then two of ten steps, then five back of a tenth of one.
	await dragScrubber(page, name, 3);
	await expect(change).toHaveText('Changing Body.mass = 4.3');
	await expect(openTooltip(page)).toHaveCount(0);
	await page.mouse.up();
	await expect(change).toHaveText('Body.mass = 4.3');
	await expect(mass).toBeFocused();
	await dragScrubber(page, name, 2, { shiftKey: true });
	await expect(change).toHaveText('Changing Body.mass = 6.3');
	await page.mouse.up();
	await dragScrubber(page, name, -5, { altKey: true });
	await expect(change).toHaveText('Changing Body.mass = 6.25');
	await page.mouse.up();
	await expect(change).toHaveText('Body.mass = 6.25');
	// Its least value is 0.001.
	await dragScrubber(page, name, -9, { shiftKey: true });
	await page.mouse.up();
	await expect(change).toHaveText('Body.mass = 0.001');
});

test("a whole number's name scrubs it by whole steps, whatever is held", async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const row = line(page, 'Spawner', 'Most copies');
	const name = row.locator('[data-slot=property-label]');
	const change = page.locator('[data-slot=property-grid-change]');
	await row.getByRole('spinbutton').fill('20');
	await row.getByRole('spinbutton').press('Enter');
	await dragScrubber(page, name, 3, { altKey: true });
	await expect(change).toHaveText('Changing Spawner.most_copies = 23');
	await page.mouse.up();
	await dragScrubber(page, name, -1, { shiftKey: true });
	await page.mouse.up();
	await expect(change).toHaveText('Spawner.most_copies = 13');
});

test("a press on a number's name focuses its field, and changes nothing", async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const row = line(page, 'Lamp', 'Intensity');
	// Two moves of 1 px: the pointer shakes, but drags nothing.
	await dragScrubber(page, row.locator('[data-slot=property-label]'), 2, { pixels: 1 });
	await page.mouse.up();
	await expect(row.getByRole('spinbutton')).toBeFocused();
	await expect(page.locator('[data-slot=property-grid-change]')).toHaveText('No change yet');
	// Released before the field takes the focus, in the frame after the press: the tooltip still
	// follows the pointer alone.
	const mass = line(page, 'Body', 'Mass');
	await mass.locator('[data-slot=property-label]').click();
	await expect(mass.getByRole('spinbutton')).toBeFocused();
	await page.mouse.move(0, 0);
	await expect(openTooltip(page)).toHaveCount(0);
	// The same with Alt held since before the press, which repeats before the focus.
	await mass.getByRole('spinbutton').blur();
	await page.evaluate(() =>
		window.addEventListener(
			'mousedown',
			() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Alt', repeat: true })),
			{ once: true }
		)
	);
	await mass.locator('[data-slot=property-label]').click();
	await expect(mass.getByRole('spinbutton')).toBeFocused();
	await page.mouse.move(0, 0);
	await expect(openTooltip(page)).toHaveCount(0);
});

test('only a number that can change has a name to drag', async ({ page }) => {
	await openDocsPage(page, 'property-grid');
	const cursorOf = (component: string, label: string) =>
		styleOf(line(page, component, label).locator('[data-slot=property-label]'), 'cursor');
	expect(await cursorOf('Body', 'Mass')).toBe('ew-resize');
	expect(await cursorOf('Body', 'Shape')).not.toBe('ew-resize');
	expect(await cursorOf('Placement', 'Scale')).not.toBe('ew-resize');
	// An optional number once it is set.
	expect(await cursorOf('Lamp', 'Range')).not.toBe('ew-resize');
	await line(page, 'Lamp', 'Range').getByRole('checkbox').check({ force: true });
	await expect(line(page, 'Lamp', 'Range').locator('[data-slot=property-label]')).toHaveCSS(
		'cursor',
		'ew-resize'
	);
	await page.getByText('disabled', { exact: true }).click();
	await expect(line(page, 'Body', 'Mass').locator('[data-slot=property-label]')).not.toHaveCSS(
		'cursor',
		'ew-resize'
	);
});

test('an angle dragged past a quarter turn leaves the other angles as they are', async ({
	page
}) => {
	await openDocsPage(page, 'property-grid');
	const rotation = line(page, 'Placement', 'Rotation');
	const change = page.locator('[data-slot=property-grid-change]');
	// From (0, 90, 0), by a step of 1: a pitch of 95 reads back from the rotation as 85.
	await dragScrubber(page, rotation.locator('[data-slot=number-field-scrubber]').first(), 95);
	await expect(change).toHaveText(/^Changing Placement\.rotation = /);
	await expect(rotation.getByRole('spinbutton', { name: 'X' })).toHaveValue('95');
	await expect(rotation.getByRole('spinbutton', { name: 'Y' })).toHaveValue('90');
	await expect(rotation.getByRole('spinbutton', { name: 'Z' })).toHaveValue('0');
	await page.mouse.up();
	await expect(change).toHaveText(/^Placement\.rotation = /);
});

test('a colour dragged through black keeps its hue, and is reported on the way', async ({
	page
}) => {
	await openDocsPage(page, 'property-grid');
	const colour = line(page, 'Lamp', 'Colour');
	const hex = colour.locator('[data-slot=color-picker-hex]');
	const change = page.locator('[data-slot=property-grid-change]');
	await hex.fill('#0000ff');
	await hex.press('Enter');
	await expect(change).toHaveText('Lamp.colour = {"r":0,"g":0,"b":1,"a":1}');
	await colour.getByRole('button', { name: 'Colour Choose a colour' }).click();
	const area = page.locator('[data-slot=color-picker-content][data-state=open] [data-part=area]');
	const box = await boxOf(area);
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	// Under the area, the colour is black; past its top right corner, the hue alone.
	await page.mouse.move(box.x + box.width / 2, box.y + box.height + 20);
	await expect(change).toHaveText('Changing Lamp.colour = {"r":0,"g":0,"b":0,"a":1}');
	await page.mouse.move(box.x + box.width + 20, box.y - 5);
	await expect(change).toHaveText('Changing Lamp.colour = {"r":0,"g":0,"b":1,"a":1}');
	await page.mouse.move(box.x + box.width / 2, box.y + box.height + 20);
	await page.mouse.up();
	await expect(change).toHaveText('Lamp.colour = {"r":0,"g":0,"b":0,"a":1}');
});

test('a colour dragged through black keeps its hue in an app that writes it back late', async ({
	page
}) => {
	await openDocsPage(page, 'property-grid');
	const colour = line(page, 'Lamp', 'Colour');
	const hex = colour.locator('[data-slot=color-picker-hex]');
	const change = page.locator('[data-slot=property-grid-change]');
	await hex.fill('#0000ff');
	await hex.press('Enter');
	await page.getByText('writesLate', { exact: true }).click();
	await colour.getByRole('button', { name: 'Colour Choose a colour' }).click();
	const area = page.locator('[data-slot=color-picker-content][data-state=open] [data-part=area]');
	const box = await boxOf(area);
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	// Under the area, the colour is black; past its top right corner, the hue alone.
	await page.mouse.move(box.x + box.width / 2, box.y + box.height + 20);
	await expect(change).toHaveText('Changing Lamp.colour = {"r":0,"g":0,"b":0,"a":1}');
	// The page writes it back in the next frame.
	await page.evaluate(
		() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
	);
	await page.mouse.move(box.x + box.width + 20, box.y - 5);
	await expect(change).toHaveText('Changing Lamp.colour = {"r":0,"g":0,"b":1,"a":1}');
	await page.mouse.move(box.x + box.width / 2, box.y + box.height + 20);
	await page.mouse.up();
	await expect(change).toHaveText('Lamp.colour = {"r":0,"g":0,"b":0,"a":1}');
	await expect(hex).toHaveValue(/^#000000/);
});

for (const writesLate of [false, true]) {
	test(`a grey keeps the hue chosen for it${writesLate ? ', written back late' : ''}`, async ({
		page
	}) => {
		await openDocsPage(page, 'property-grid');
		const colour = line(page, 'Lamp', 'Colour');
		const hex = colour.locator('[data-slot=color-picker-hex]');
		if (writesLate) await page.getByText('writesLate', { exact: true }).click();
		await hex.fill('#808080');
		await hex.press('Enter');
		await colour.getByRole('button', { name: 'Colour Choose a colour' }).click();
		const picker = page.locator('[data-slot=color-picker-content][data-state=open]');
		const hue = picker.getByRole('slider', { name: 'Hue' });
		const thumb = await boxOf(hue);
		await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + thumb.height / 2);
		await page.mouse.down();
		await page.mouse.move(thumb.x + 100, thumb.y + thumb.height / 2);
		await expect(hue).not.toHaveAttribute('aria-valuenow', '0');
		const chosen = await hue.getAttribute('aria-valuenow');
		await page.mouse.up();
		await page.evaluate(
			() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
		);
		await expect(hue).toHaveAttribute('aria-valuenow', chosen!);
		for (const key of ['Home', 'ArrowRight', 'PageUp']) await hue.press(key);
		await expect(hue).toHaveAttribute('aria-valuenow', '11');
	});
}

test("a row's marks sit at its right end, can outline it, and leave the other rows", async ({
	page
}) => {
	await openDocsPage(page, 'property-grid');
	const mass = line(page, 'Body', 'Mass').locator('[data-field-frame]');
	const motion = line(page, 'Body', 'Motion').getByRole('combobox');
	const massBefore = await boxOf(mass);
	const motionBefore = await boxOf(motion);
	await page.getByText('rowMarks', { exact: true }).click();
	const lock = line(page, 'Body', 'Mass').getByRole('img', { name: 'Locked' });
	await expect(lock).toBeVisible();
	const lockBox = await boxOf(lock);
	expect(lockBox.width).toBe(16);
	expect(lockBox.x + lockBox.width).toBeCloseTo(massBefore.x + massBefore.width, 1);
	// The field leaves room for the 16 px lock and a 6 px gap.
	expect((await boxOf(mass)).width).toBeCloseTo(massBefore.width - 22, 1);
	const motionAfter = await boxOf(motion);
	expect([motionAfter.x, motionAfter.width]).toEqual([motionBefore.x, motionBefore.width]);

	// Shape's row holds the row of its variant's field; the docs' outline is 2 px out of it.
	const shape = page.locator('[data-slot=property-row][data-path=shape]');
	const shapeBox = await boxOf(shape);
	const nestedBox = await boxOf(shape.locator('[data-slot=property-row]'));
	expect(shapeBox.y + shapeBox.height).toBeCloseTo(nestedBox.y + nestedBox.height, 1);
	expect(await boxOf(shape.locator('[data-slot=row-outline]'))).toEqual({
		x: shapeBox.x - 2,
		y: shapeBox.y - 2,
		width: shapeBox.width + 4,
		height: shapeBox.height + 4
	});
});

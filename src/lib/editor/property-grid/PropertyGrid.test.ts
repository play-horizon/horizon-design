/**
 * Tests of `PropertyGrid` against the example schema (`src/routes/property-schema.ts`), a
 * hand-written module of the shape a schema generator writes, passed as it is: each type's editor
 * and the path and value of each change it commits (vectors by axis, a rotation as Euler angles,
 * worked out by hand; a colour typed as hex, and one without opacity), optionals set and emptied,
 * a slider for a number of a short range or with an end of its own, a struct of checkboxes on one line,
 * enums of both shapes and their variants' fields, layers, lists and the focus as their elements go,
 * the app's own kinds handed to `custom`, mixed values, a disabled grid, the translated texts, the
 * names its icon-only buttons require, the marks at a row's end, and the field's tooltip.
 * @module
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { createRawSnippet } from 'svelte';
import { moveScrubber, pressScrubber, scrub } from '../../../test/scrub.js';
import { components, types, values } from '../../../routes/property-schema';
import { propertyGridLabels as labels } from '../../../test/property-grid-labels';
import PropertyGrid from './PropertyGrid.svelte';
import type { CustomEditor, PropertyGridLabels } from './context';
import type { PropertyPath } from './metadata';

function componentNamed(name: string) {
	const component = components.find((c) => c.name === name);
	if (!component) throw new Error(`no component ${name}`);
	return component;
}

function setup(
	name: string,
	props: Partial<{
		value: object;
		mixed: (path: PropertyPath) => boolean;
		disabled: boolean;
		translate: (text: string) => string;
		custom: import('svelte').Snippet<[CustomEditor]>;
		rowEnd: import('svelte').Snippet<[PropertyPath]>;
	}> = {}
) {
	const onValueChange = vi.fn();
	const onValueChangeEnd = vi.fn();
	const component = componentNamed(name);
	const result = render(PropertyGrid, {
		// The generated shape, passed as it is.
		fields: component.fields,
		types,
		value: values[name],
		labels,
		onValueChange,
		onValueChangeEnd,
		...props
	});
	/** The row group of the field labelled `label` (not a group inside its editor). */
	const row = (label: string) => within(rowElement(label));
	const rowElement = (label: string) => {
		const rows = result
			.getAllByRole('group', { name: label })
			.filter((group) => group.dataset.slot === 'property-row');
		if (rows.length !== 1) throw new Error(`${rows.length} rows labelled ${label}`);
		return rows[0];
	};
	return { ...result, onValueChange, onValueChangeEnd, row, rowElement };
}

/** The slider of "Bounce" in the grid of a "Body", inside an element of `tag`. */
async function setupIn<Tag extends 'fieldset' | 'form'>(tag: Tag) {
	const { container, row, rerender, onValueChangeEnd } = setup('Body');
	const around = document.createElement(tag);
	container.replaceWith(around);
	around.append(container);
	// The slider looks for its fieldset and its form as it is mounted: a mixed number has none.
	await rerender({ mixed: () => true });
	await rerender({ mixed: () => false });
	return { slider: row('Bounce').getByRole('slider'), around, rerender, onValueChangeEnd };
}

/** Presses `slider`, on a track 100 px wide, at `x`. */
async function hold(slider: HTMLElement, x: number) {
	const control = slider.closest<HTMLElement>('[data-part=control]')!;
	control.getBoundingClientRect = () => new DOMRect(0, 0, 100, 10);
	await fireEvent.pointerDown(control, { button: 0, clientX: x, clientY: 5 });
	await waitFor(() => expect(slider.getAttribute('aria-valuenow')).toBe(String(x / 100)));
}

/** Moves the pointer that holds `slider` to `x`. */
async function moveTo(slider: HTMLElement, x: number) {
	await fireEvent.pointerMove(document, { button: 0, buttons: 1, clientX: x, clientY: 5 });
	await waitFor(() => expect(slider.getAttribute('aria-valuenow')).toBe(String(x / 100)));
}

const letGo = (x: number) => fireEvent.pointerUp(document, { button: 0, clientX: x, clientY: 5 });

describe('PropertyGrid', () => {
	it('labels each field, through translate', () => {
		const { container } = setup('Lamp', { translate: (text) => text.toUpperCase() });
		const names = [...container.querySelectorAll<HTMLElement>('[data-slot=property-row]')]
			.map((group) => group.getAttribute('aria-labelledby'))
			.map((id) => document.getElementById(id!)?.textContent?.trim());
		expect(names).toEqual(['ENABLED', 'COLOUR', 'INTENSITY', 'RANGE', 'SHADOWS']);
	});

	it('describes a field with its description, and one without by nothing', () => {
		const { rowElement } = setup('Spawner');
		const id = rowElement('Most copies').getAttribute('aria-describedby');
		expect(document.getElementById(id!)?.textContent).toBe('The most copies alive at once.');

		const [name] = componentNamed('Spawner').fields;
		const { getByRole } = render(PropertyGrid, {
			fields: [{ ...name, label: 'Alone', description: undefined }],
			types,
			value: values.Spawner,
			labels
		});
		expect(getByRole('group', { name: 'Alone' }).hasAttribute('aria-describedby')).toBe(false);
	});

	it("draws the marks of each row at its end, from the row's path", () => {
		const rowEnd = createRawSnippet<[PropertyPath]>((path) => ({
			render: () => `<i>${JSON.stringify(path())}</i>`
		}));
		const marks = (container: HTMLElement) =>
			[...container.querySelectorAll('[data-slot=property-row]')].map(
				(row) =>
					row.querySelector(':scope > [data-slot=property-line] [data-slot=property-row-end] i')
						?.textContent
			);
		// An enum's variant's field and a struct's fields are nested rows.
		expect(marks(setup('Body', { rowEnd }).container)).toEqual([
			'["motion"]',
			'["mass"]',
			'["layers"]',
			'["shape"]',
			'["shape","half_extents"]',
			'["bounce"]',
			'["friction"]',
			'["locked_position"]',
			'["turn_lock"]',
			'["turn_lock","x"]',
			'["turn_lock","y"]'
		]);
		// A struct's checkboxes on one line have theirs beside each.
		const body = setup('Body', { rowEnd });
		expect(within(body.container).getAllByText('["locked_position","y"]')).toHaveLength(1);
		const spawner = setup('Spawner', { rowEnd });
		expect(marks(spawner.container)).toEqual([
			'["name"]',
			'["most_copies"]',
			'["prefab"]',
			'["tags"]',
			'["tags",0]',
			'["tags",1]',
			'["note"]'
		]);
		// The mark comes after an element's remove button.
		const remove = spawner.getByRole('button', { name: 'Remove 1 from Tags' });
		const mark = spawner.getByText('["tags",0]');
		expect(remove.compareDocumentPosition(mark)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	});

	it('puts a slider before a number whose range is 1,000 wide at most', async () => {
		const user = userEvent.setup();
		const body = setup('Body');
		// From 0 to 1, by a hundredth.
		const slider = body.row('Bounce').getByRole('slider', { name: 'Bounce' });
		expect(slider.getAttribute('aria-valuenow')).toBe('0.35');
		slider.focus();
		await user.keyboard('{ArrowRight}');
		expect(body.onValueChange).toHaveBeenLastCalledWith(['bounce'], 0.36);
		expect(body.onValueChangeEnd.mock.calls).toEqual([[['bounce'], 0.36]]);
		// A mass has no highest value.
		expect(body.row('Mass').queryByRole('slider')).toBeNull();

		// From 1 to 500, whole.
		const spawner = setup('Spawner');
		spawner.row('Most copies').getByRole('slider').focus();
		await user.keyboard('{ArrowLeft}');
		expect(spawner.onValueChangeEnd.mock.calls).toEqual([[['most_copies'], 19]]);
		// From 0 to 100,000.
		expect(setup('Lamp').row('Intensity').queryByRole('slider')).toBeNull();
	});

	it('slides a number up to its `sliderMax`, over which it is typed', async () => {
		const user = userEvent.setup();
		const { row, rerender, onValueChange, onValueChangeEnd } = setup('Body');
		const slider = row('Friction').getByRole('slider', { name: 'Friction' });
		const field = row('Friction').getByRole<HTMLInputElement>('spinbutton');
		expect(slider.getAttribute('aria-valuemax')).toBe('1');
		await rerender({ value: { ...values.Body, friction: 50 } });
		expect(slider.getAttribute('aria-valuenow')).toBe('1');
		expect(slider.getAttribute('aria-valuetext')).toBe('50');
		expect(field.value).toBe('50');
		// The thumb pressed and let go where it is, then a key that would go on past the end.
		await fireEvent.pointerDown(slider, { button: 0, clientX: 100, clientY: 5 });
		await letGo(100);
		slider.focus();
		await user.keyboard('{ArrowRight}');
		await fireEvent.blur(slider);
		expect(onValueChange).not.toHaveBeenCalled();
		expect(onValueChangeEnd).not.toHaveBeenCalled();
		await user.clear(field);
		await user.type(field, '60{Enter}');
		expect(onValueChangeEnd.mock.calls).toEqual([[['friction'], 60]]);
		slider.focus();
		await user.keyboard('{ArrowLeft}');
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['friction'], 0.99);
	});

	it.each([
		{ about: 'a `sliderMax` over the `max`', min: 0, max: 1, sliderMax: 5, end: '1' },
		{ about: 'a `sliderMax` under the `min`', min: 1, max: null, sliderMax: 0, end: undefined },
		{ about: 'a `sliderMax` and no `min`', min: null, max: null, sliderMax: 1, end: undefined }
	])('ends the slider of a number with $about at $end', ({ min, max, sliderMax, end }) => {
		const field = componentNamed('Body').fields.find(({ name }) => name === 'friction')!;
		const { queryByRole } = render(PropertyGrid, {
			fields: [{ ...field, min, max, sliderMax }],
			types,
			value: values.Body,
			labels
		});
		expect(queryByRole('slider')?.getAttribute('aria-valuemax')).toBe(end);
	});

	it.each([1, 0.234])('commits nothing for a press of the thumb at %d', async (friction) => {
		const { row, onValueChange, onValueChangeEnd } = setup('Body', {
			value: { ...values.Body, friction }
		});
		const slider = row('Friction').getByRole('slider');
		await fireEvent.pointerDown(slider, { button: 0, clientX: 100 * friction, clientY: 5 });
		await letGo(100 * friction);
		await fireEvent.blur(slider);
		expect(onValueChange).not.toHaveBeenCalled();
		expect(onValueChangeEnd).not.toHaveBeenCalled();
	});

	it('steps on from where the slider is while the app writes back late', async () => {
		const user = userEvent.setup();
		const { row, onValueChangeEnd } = setup('Body');
		row('Bounce').getByRole('slider').focus();
		await user.keyboard('{ArrowRight}{ArrowRight}{ArrowLeft}');
		expect(onValueChangeEnd.mock.calls.map(([, next]) => next)).toEqual([0.36, 0.37, 0.36]);
	});

	it('commits where a pointer lets the slider go, whatever the app writes meanwhile', async () => {
		const { row, rerender, onValueChangeEnd } = setup('Body');
		const slider = row('Bounce').getByRole('slider');
		const write = (bounce: number) => rerender({ value: { ...values.Body, bounce } });
		await hold(slider, 40);
		await moveTo(slider, 90);
		await write(0.4);
		await write(0.2);
		expect(slider.getAttribute('aria-valuenow')).toBe('0.9');
		await letGo(90);
		await waitFor(() => expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['bounce'], 0.9));
		// Let go, it follows the app again.
		await write(0.5);
		expect(slider.getAttribute('aria-valuenow')).toBe('0.5');
	});

	it('keeps a drag that a key interrupts', async () => {
		const { row, rerender, onValueChangeEnd } = setup('Body');
		const slider = row('Bounce').getByRole('slider');
		await hold(slider, 40);
		await moveTo(slider, 90);
		await fireEvent.keyDown(slider, { key: 'Shift' });
		await rerender({ value: { ...values.Body, bounce: 0.1 } });
		expect(slider.getAttribute('aria-valuenow')).toBe('0.9');
		await letGo(90);
		await waitFor(() => expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['bounce'], 0.9));
	});

	it.each([
		['writes what it passes through', true],
		['writes only its end', false]
	])('commits a drag that loses the focus, in an app that %s', async (_, isLive) => {
		const { row, rerender, onValueChangeEnd } = setup('Body');
		const slider = row('Bounce').getByRole('slider');
		await hold(slider, 40);
		await moveTo(slider, 90);
		if (isLive) await rerender({ value: { ...values.Body, bounce: 0.9 } });
		await fireEvent.blur(slider);
		expect(slider.getAttribute('aria-valuenow')).toBe('0.9');
		await letGo(90);
		await waitFor(() => expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['bounce'], 0.9));
	});

	it('forgets a drag cancelled by a fieldset turned off', async () => {
		const { slider, around: fieldset, rerender, onValueChangeEnd } = await setupIn('fieldset');
		await hold(slider, 72);
		fieldset.disabled = true;
		await waitFor(() => expect(slider.getAttribute('aria-valuenow')).toBe('0.35'));
		fieldset.disabled = false;
		await rerender({ value: { ...values.Body, bounce: 0.2 } });
		expect(slider.getAttribute('aria-valuenow')).toBe('0.2');
		await letGo(72);
		expect(onValueChangeEnd).not.toHaveBeenCalled();
	});

	it.each([
		['at rest', false],
		['with the focus', true]
	])('follows the app after a reset of the form around it, %s', async (_, isFocused) => {
		const { slider, around: form, rerender, onValueChangeEnd } = await setupIn('form');
		await rerender({ value: { ...values.Body, bounce: 0.6 } });
		if (isFocused) slider.focus();
		form.reset();
		await waitFor(() => expect(slider.getAttribute('aria-valuenow')).toBe('0.35'));
		await rerender({ value: { ...values.Body, bounce: 0.2 } });
		expect(slider.getAttribute('aria-valuenow')).toBe('0.2');
		await fireEvent.pointerDown(slider, { button: 0 });
		await letGo(20);
		expect(onValueChangeEnd).not.toHaveBeenCalled();
	});

	it('commits what it shows when a reset moves it during a drag', async () => {
		const { slider, around: form, rerender, onValueChangeEnd } = await setupIn('form');
		await rerender({ value: { ...values.Body, bounce: 0.6 } });
		await hold(slider, 88);
		form.reset();
		await waitFor(() => expect(slider.getAttribute('aria-valuenow')).toBe('0.35'));
		await letGo(88);
		await waitFor(() => expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['bounce'], 0.35));
		expect(slider.getAttribute('aria-valuenow')).toBe('0.35');
	});

	it('takes a key pressed in the task of a reset', async () => {
		const { slider, around: form, onValueChangeEnd } = await setupIn('form');
		slider.focus();
		form.reset();
		await fireEvent.keyDown(slider, { key: 'ArrowRight' });
		await waitFor(() => expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['bounce'], 0.36));
	});

	it('follows the app after a press of the right button', async () => {
		const { row, rerender, onValueChangeEnd } = setup('Body');
		const slider = row('Bounce').getByRole('slider');
		await fireEvent.pointerDown(slider, { button: 2 });
		await fireEvent.pointerUp(slider, { button: 2 });
		await rerender({ value: { ...values.Body, bounce: 0.2 } });
		expect(slider.getAttribute('aria-valuenow')).toBe('0.2');
		expect(onValueChangeEnd).not.toHaveBeenCalled();
	});

	it('shows what the app wrote meanwhile once let go where it began', async () => {
		const { row, rerender, onValueChangeEnd } = setup('Body');
		const slider = row('Bounce').getByRole('slider');
		await hold(slider, 40);
		await moveTo(slider, 90);
		await moveTo(slider, 35);
		await rerender({ value: { ...values.Body, bounce: 0.2 } });
		await letGo(35);
		await waitFor(() => expect(slider.getAttribute('aria-valuenow')).toBe('0.2'));
		expect(onValueChangeEnd).not.toHaveBeenCalled();
	});

	it('follows an app that writes only what is let go, an undo included', async () => {
		const { row, rerender, onValueChangeEnd } = setup('Body');
		const slider = row('Bounce').getByRole('slider');
		await hold(slider, 90);
		await moveTo(slider, 40);
		await moveTo(slider, 90);
		await letGo(90);
		await waitFor(() => expect(onValueChangeEnd).toHaveBeenCalledWith(['bounce'], 0.9));
		await rerender({ value: { ...values.Body, bounce: 0.9 } });
		await rerender({ value: { ...values.Body, bounce: 0.4 } });
		expect(slider.getAttribute('aria-valuenow')).toBe('0.4');
	});

	it.each([
		['the grid turned off', { disabled: true }, { disabled: false }],
		['a mixed value', { mixed: () => true }, { mixed: () => false }]
	])('lets the slider go when %s cuts the drag short', async (_, cut, over) => {
		const { row, rerender } = setup('Body');
		await hold(row('Bounce').getByRole('slider'), 90);
		await rerender(cut);
		await rerender({ ...over, value: { ...values.Body, bounce: 0.2 } });
		const shown = () => row('Bounce').getByRole('slider').getAttribute('aria-valuenow');
		await waitFor(() => expect(shown()).toBe('0.2'));
		await rerender({ value: { ...values.Body, bounce: 0.5 } });
		expect(shown()).toBe('0.5');
	});

	it('gives the slider back to a value the app kept, once it loses the focus', async () => {
		const user = userEvent.setup();
		const { row } = setup('Body');
		const slider = row('Bounce').getByRole('slider');
		slider.focus();
		await user.keyboard('{ArrowRight}');
		expect(slider.getAttribute('aria-valuenow')).toBe('0.36');
		await user.tab();
		await waitFor(() => expect(slider.getAttribute('aria-valuenow')).toBe('0.35'));
	});

	it.each([
		['the grid turned off', { disabled: true }, { disabled: false }],
		['a mixed value', { mixed: () => true }, { mixed: () => false }]
	])('shows the value again after a slide cut short by %s', async (_, cut, over) => {
		const user = userEvent.setup();
		const { row, rerender } = setup('Body');
		row('Bounce').getByRole('slider').focus();
		await user.keyboard('{ArrowRight}');
		await rerender(cut);
		await rerender(over);
		await waitFor(() =>
			expect(row('Bounce').getByRole('slider').getAttribute('aria-valuenow')).toBe('0.35')
		);
	});

	it('leaves the checkboxes of a struct with no value empty', () => {
		const { row } = setup('Body', { value: { ...values.Body, locked_position: undefined } });
		const boxes = row('Locked position').getAllByRole<HTMLInputElement>('checkbox');
		expect(boxes.map((box) => box.checked)).toEqual([false, false, false]);
	});

	it('gives a mixed number no slider', () => {
		const { row } = setup('Body', { mixed: (path) => path[0] === 'bounce' });
		expect(row('Bounce').queryByRole('slider')).toBeNull();
		expect(row('Bounce').getByRole('spinbutton').getAttribute('placeholder')).toBe('Mixed');
	});

	it("has a struct's three checkboxes on its own row", async () => {
		const { row, onValueChangeEnd } = setup('Body', {
			mixed: (path) => path.join('.') === 'locked_position.z'
		});
		const locks = row('Locked position').getAllByRole<HTMLInputElement>('checkbox');
		expect(locks.map((lock) => [lock.checked, lock.indeterminate])).toEqual([
			[false, false],
			[true, false],
			[false, true]
		]);
		expect(row('Locked position').queryAllByRole('group')).toHaveLength(0);
		await fireEvent.click(row('Locked position').getByRole('checkbox', { name: 'X' }));
		expect(onValueChangeEnd.mock.calls).toEqual([[['locked_position', 'x'], true]]);
	});

	it('adds nothing to the rows without rowEnd', () => {
		const { container } = setup('Body');
		expect(container.querySelector('[data-slot=property-row-end]')).toBeNull();
	});

	it('commits a vector one axis at a time', async () => {
		const user = userEvent.setup();
		const { row, onValueChange, onValueChangeEnd } = setup('Placement');
		const y = row('Position').getByRole('spinbutton', { name: 'Y' });
		await user.clear(y);
		await user.type(y, '4');
		expect(onValueChangeEnd).not.toHaveBeenCalled();
		await user.keyboard('{Enter}');
		expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['position', 'y'], 4);
		// Typing isn't a drag: nothing is reported on the way.
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it('edits a rotation as Euler angles in degrees, and commits the whole rotation', async () => {
		const user = userEvent.setup();
		const { row, onValueChangeEnd } = setup('Placement');
		const rotation = row('Rotation');
		// (0, √½, 0, √½) is a quarter turn about Y.
		expect((rotation.getByRole('spinbutton', { name: 'Y' }) as HTMLInputElement).value).toBe('90');
		const x = rotation.getByRole('spinbutton', { name: 'X' });
		await user.clear(x);
		await user.type(x, '90');
		await user.keyboard('{Enter}');
		// Yaw 90° then pitch 90°: (0, √½, 0, √½) · (√½, 0, 0, √½) = (½, ½, −½, ½).
		const [path, rotated] = onValueChangeEnd.mock.lastCall!;
		expect(path).toEqual(['rotation']);
		for (const [axis, expected] of Object.entries({ x: 0.5, y: 0.5, z: -0.5, w: 0.5 })) {
			expect(rotated[axis]).toBeCloseTo(expected, 12);
		}
	});

	it('toggles a checkbox', async () => {
		const { row, onValueChangeEnd } = setup('Lamp');
		await fireEvent.click(row('Enabled').getByRole('checkbox', { name: 'Enabled' }));
		expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['enabled'], false);
	});

	it('commits a colour typed as hex', async () => {
		const { row, onValueChangeEnd } = setup('Lamp');
		const hex = row('Colour').getByRole('textbox', { name: 'Colour Hex' }) as HTMLInputElement;
		hex.value = '#00ff00';
		await fireEvent.change(hex);
		expect(onValueChangeEnd.mock.calls).toEqual([[['colour'], { r: 0, g: 1, b: 0, a: 1 }]]);
	});

	it("names each colour's hex field by its label, a list's after the list", () => {
		const [colour] = componentNamed('Lamp').fields.filter((field) => field.name === 'colour');
		const black = { r: 0, g: 0, b: 0, a: 1 };
		const { getByRole, getAllByRole } = render(PropertyGrid, {
			fields: [
				{ ...colour, name: 'glow', label: 'Glow' },
				{ ...colour, name: 'rim', label: 'Rim', type: { kind: 'named', name: 'Rim' } },
				{
					...colour,
					name: 'shades',
					label: 'Shades',
					type: { kind: 'list', element: { kind: 'color', opacity: true } }
				}
			],
			types: {
				Rim: {
					kind: 'struct',
					fields: [{ ...colour, name: 'edge', label: 'Edge' }]
				}
			},
			value: { glow: black, rim: { edge: black }, shades: [black, black] },
			labels
		});
		const fields = ['Glow Hex', 'Edge Hex', 'Shades 1 Hex', 'Shades 2 Hex'];
		expect(getAllByRole('textbox')).toEqual(fields.map((name) => getByRole('textbox', { name })));
	});

	it('edits a colour whose opacity means nothing without it, and commits it opaque', async () => {
		const [colour] = componentNamed('Lamp').fields.filter((field) => field.name === 'colour');
		const onValueChangeEnd = vi.fn();
		const { getByRole, queryByLabelText } = render(PropertyGrid, {
			fields: [{ ...colour, type: { kind: 'color', opacity: false } }],
			types,
			value: { colour: { r: 1, g: 0, b: 0, a: 0.5 } },
			labels,
			onValueChangeEnd
		});
		const hex = getByRole('textbox', { name: 'Colour Hex' }) as HTMLInputElement;
		expect(hex.value).toBe('#FF0000');
		await fireEvent.click(getByRole('button', { name: 'Colour Choose a colour' }));
		await waitFor(() => getByRole('slider', { name: 'Hue' }));
		expect(queryByLabelText('Opacity')).toBeNull();
		hex.value = '#00ff00';
		await fireEvent.change(hex);
		expect(onValueChangeEnd.mock.calls).toEqual([[['colour'], { r: 0, g: 1, b: 0, a: 1 }]]);
	});

	it('writes a number with its unit, and keeps it in its range', async () => {
		const user = userEvent.setup();
		const { row, onValueChangeEnd } = setup('Lamp');
		const intensity = row('Intensity');
		expect(intensity.getByText('lm')).toBeTruthy();
		const field = intensity.getByRole('spinbutton', { name: 'Intensity' });
		await user.clear(field);
		await user.type(field, '-5');
		await user.tab();
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['intensity'], 0);
	});

	it('commits a whole count in its range', async () => {
		const user = userEvent.setup();
		const { row, onValueChangeEnd } = setup('Spawner');
		const field = row('Most copies').getByRole('spinbutton', { name: 'Most copies' });
		expect((field as HTMLInputElement).value).toBe('20');
		await user.clear(field);
		await user.type(field, '1000');
		await user.keyboard('{Enter}');
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['most_copies'], 500);
	});

	it('commits a text as the focus leaves it', async () => {
		const user = userEvent.setup();
		const { row, onValueChangeEnd } = setup('Spawner');
		const name = row('Name').getByRole('textbox', { name: 'Name' });
		await user.clear(name);
		await user.type(name, 'Gem spawner');
		expect(onValueChangeEnd).not.toHaveBeenCalled();
		await user.tab();
		expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['name'], 'Gem spawner');
	});

	it('sets an optional from its default, and empties it', async () => {
		const { row, onValueChangeEnd, rerender } = setup('Lamp');
		const range = row('Range');
		expect(range.queryByRole('spinbutton')).toBeNull();
		await fireEvent.click(range.getByRole('checkbox', { name: 'Use Range' }));
		// 0, inside the field's range (from 0).
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['range'], 0);

		await rerender({ value: { ...values.Lamp, range: 25 } });
		const set = row('Range');
		expect((set.getByRole('spinbutton', { name: 'Range' }) as HTMLInputElement).value).toBe('25');
		await fireEvent.click(set.getByRole('checkbox', { name: 'Use Range' }));
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['range'], null);
	});

	it("shows an optional struct's fields under it", async () => {
		const { row, onValueChangeEnd } = setup('Body');
		const lock = row('Turn lock');
		await fireEvent.click(lock.getByRole('checkbox', { name: 'X' }));
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['turn_lock', 'x'], false);
		await fireEvent.click(lock.getByRole('checkbox', { name: 'Use Turn lock' }));
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['turn_lock'], null);
	});

	it("picks an enum's variant by name", async () => {
		const user = userEvent.setup();
		const { row, onValueChangeEnd, getByRole } = setup('Body');
		const motion = row('Motion').getByRole('combobox', { name: 'Motion' });
		expect(motion.textContent).toContain('Dynamic');
		await user.click(motion);
		await user.click(getByRole('option', { name: 'Kinematic' }));
		expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['motion'], 'Kinematic');
	});

	it("shows a variant's fields, and makes a new variant from its defaults", async () => {
		const user = userEvent.setup();
		const { row, onValueChangeEnd, getByRole } = setup('Body');
		const shape = row('Shape');
		const halfExtents = within(
			shape
				.getAllByRole('group', { name: 'Half extents' })
				.find((group) => group.dataset.slot === 'property-row')!
		);
		expect((halfExtents.getByRole('spinbutton', { name: 'Y' }) as HTMLInputElement).value).toBe(
			'1'
		);
		await user.clear(halfExtents.getByRole('spinbutton', { name: 'Y' }));
		await user.type(halfExtents.getByRole('spinbutton', { name: 'Y' }), '2');
		await user.keyboard('{Enter}');
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['shape', 'half_extents', 'y'], 2);

		await user.click(shape.getByRole('combobox', { name: 'Shape' }));
		// A mesh can't be made from nothing: the variant can't be chosen here.
		expect(getByRole('option', { name: 'Mesh' }).dataset.disabled).toBe('');
		await user.click(getByRole('option', { name: 'Sphere' }));
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['shape'], { kind: 'Sphere', radius: 0 });
	});

	it('toggles layers, layer 1 being bit 0', async () => {
		const { row, onValueChangeEnd } = setup('Body');
		const layers = row('Layers');
		// 0b101: layers 1 and 3.
		const pressed = layers
			.getAllByRole('button')
			.filter((button) => button.getAttribute('aria-pressed') === 'true')
			.map((button) => button.textContent?.trim());
		expect(pressed).toEqual(['1', '3']);
		await fireEvent.click(layers.getByRole('button', { name: 'Layer 2' }));
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['layers'], 0b111);
		await fireEvent.click(layers.getByRole('button', { name: 'Layer 32' }));
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['layers'], 2 ** 31 + 0b101);
	});

	it("edits a list's elements, removes one and adds one", async () => {
		const user = userEvent.setup();
		const { row, onValueChangeEnd } = setup('Spawner');
		const tags = row('Tags');
		const second = tags.getByRole('textbox', { name: 'Tags 2' }) as HTMLInputElement;
		expect(second.value).toBe('level-1');
		await user.clear(second);
		await user.type(second, 'level-2');
		await user.tab();
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['tags', 1], 'level-2');
		await fireEvent.click(tags.getByRole('button', { name: 'Remove 1 from Tags' }));
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['tags'], ['level-1']);
		await fireEvent.click(tags.getByRole('button', { name: 'Add to Tags' }));
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['tags'], ['coins', 'level-1', '']);
	});

	it('gives the focus to the next remove button, then to the add button, as elements go', async () => {
		const user = userEvent.setup();
		const { fields } = componentNamed('Spawner');
		// Applied at once, as an app does.
		let value: object = { ...values.Spawner, tags: ['a', 'b', 'c'] };
		const { getByRole, rerender } = render(PropertyGrid, {
			fields,
			types,
			value,
			labels,
			onValueChangeEnd: ([field], next) => {
				value = { ...value, [field]: next };
				void rerender({ value });
			}
		});
		const button = (name: string) => getByRole('button', { name });
		button('Remove 2 from Tags').focus();
		await user.keyboard('{Enter}');
		// The third element took the second one's place, then the first is the last left.
		await waitFor(() => expect(document.activeElement).toBe(button('Remove 2 from Tags')));
		await user.keyboard('{Enter}');
		await waitFor(() => expect(document.activeElement).toBe(button('Remove 1 from Tags')));
		await user.keyboard('{Enter}');
		await waitFor(() => expect(document.activeElement).toBe(button('Add to Tags')));
	});

	it("hands the app's own kinds to custom, with what it needs", async () => {
		const editors: CustomEditor[] = [];
		const custom = createRawSnippet<[CustomEditor]>((editor) => {
			editors.push(editor());
			return { render: () => `<button>${editor().label}</button>` };
		});
		const { onValueChangeEnd } = setup('Spawner', { custom });
		expect(editors).toHaveLength(1);
		const [prefab] = editors;
		expect(prefab.path).toEqual(['prefab']);
		expect(prefab.type).toEqual({
			kind: 'optional',
			inner: { kind: 'document', document: 'prefab' }
		});
		expect(prefab.value).toBeNull();
		expect(prefab.label).toBe('Prefab');
		expect(prefab.mixed).toBe(false);
		prefab.change('coin');
		expect(onValueChangeEnd).toHaveBeenLastCalledWith(['prefab'], 'coin');
	});

	it("shows a row's label only when the app gives no custom editor", () => {
		const { row } = setup('Spawner');
		expect(row('Prefab').queryByRole('button')).toBeNull();
		expect(row('Prefab').queryByRole('checkbox')).toBeNull();
	});

	it('shows mixed values empty, with the placeholder or a dash, and hides a mixed list', () => {
		const mixed = new Set(['intensity', 'enabled', 'colour', 'position.y']);
		const lamp = setup('Lamp', { mixed: (path) => mixed.has(path.join('.')) });
		expect((lamp.row('Intensity').getByRole('spinbutton') as HTMLInputElement).placeholder).toBe(
			'Mixed'
		);
		expect(lamp.row('Intensity').getByRole('spinbutton')).toHaveProperty('value', '');
		const box = lamp.row('Enabled').getByRole('checkbox', { name: 'Enabled' });
		expect(box.closest('[data-part=root]')?.getAttribute('data-state')).toBe('indeterminate');
		// A colour has no placeholder: the mark is beside the label.
		expect(lamp.row('Colour').getByText('Mixed')).toBeTruthy();
		lamp.unmount();

		const placement = setup('Placement', { mixed: (path) => mixed.has(path.join('.')) });
		const position = placement.row('Position');
		expect(position.getByRole('spinbutton', { name: 'Y' })).toHaveProperty('placeholder', 'Mixed');
		expect(position.getByRole('spinbutton', { name: 'X' })).toHaveProperty('value', '12.5');
		placement.unmount();

		const spawner = setup('Spawner', { mixed: (path) => path.join('.') === 'tags' });
		expect(spawner.row('Tags').queryAllByRole('textbox')).toHaveLength(0);
		expect(spawner.row('Tags').queryByRole('button', { name: 'Add to Tags' })).toBeNull();
		expect(spawner.row('Tags').getByText('Mixed')).toBeTruthy();
	});

	it('shows a mixed text empty, with the placeholder, and commits what is typed', async () => {
		const { row, onValueChangeEnd } = setup('Spawner', {
			mixed: (path) => path.join('.') === 'name'
		});
		const text = row('Name').getByRole('textbox') as HTMLInputElement;
		expect([text.value, text.placeholder]).toEqual(['', 'Mixed']);
		await fireEvent.change(text, { target: { value: 'North gate' } });
		expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['name'], 'North gate');
	});

	it("doesn't mark a mixed number as invalid when 0 is out of its range", () => {
		// The mass goes from 0.001 up: an empty field isn't a mass of 0.
		const { row } = setup('Body', { mixed: (path) => path.join('.') === 'mass' });
		const mass = row('Mass').getByRole('spinbutton');
		expect(mass).toHaveProperty('value', '');
		expect(mass.getAttribute('aria-invalid')).toBeNull();
	});

	it('scrubs a mixed number from 0 when its name is dragged', async () => {
		const { getByText, onValueChange, onValueChangeEnd } = setup('Lamp', {
			mixed: (path) => path.join('.') === 'intensity'
		});
		await scrub(getByText('Intensity'), 2);
		expect(onValueChange.mock.calls).toEqual([
			[['intensity'], 0.1],
			[['intensity'], 0.2]
		]);
		expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['intensity'], 0.2);
	});

	it("scrubs a list's number when its name is dragged", async () => {
		const [mass] = componentNamed('Body').fields.filter((field) => field.name === 'mass');
		const onValueChangeEnd = vi.fn();
		const { getByText } = render(PropertyGrid, {
			fields: [{ ...mass, type: { kind: 'list', element: mass.type } }],
			types,
			value: { mass: [1, 2] },
			labels,
			onValueChangeEnd
		});
		await scrub(getByText('2'), 2);
		expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['mass', 1], 2.2);
	});

	it('commits nothing for a drag that ends where it began, and reports the first value again', async () => {
		const [mass] = componentNamed('Body').fields.filter((field) => field.name === 'mass');
		const onValueChange = vi.fn();
		const onValueChangeEnd = vi.fn();
		const { getByText } = render(PropertyGrid, {
			fields: [mass],
			types,
			// Shown as 2.346.
			value: { mass: 2.3456 },
			labels,
			onValueChange,
			onValueChangeEnd
		});
		await scrub(getByText('Mass'), [1, -1]);
		expect(onValueChange.mock.calls).toEqual([
			[['mass'], 2.446],
			[['mass'], 2.3456]
		]);
		expect(onValueChangeEnd).not.toHaveBeenCalled();
	});

	it('gives back the very rotation a drag given up with Escape started from', async () => {
		const from = { x: -1, y: 0, z: 0, w: 0 };
		const placement = setup('Placement', { value: { ...values.Placement, rotation: from } });
		const rotation = placement.row('Rotation');
		const x = rotation.getByRole('spinbutton', { name: 'X' }) as HTMLInputElement;
		const before = x.value;
		await pressScrubber(rotation.getByText('X'));
		await moveScrubber(5);
		expect(x.value).not.toBe(before);
		await fireEvent.keyDown(document.body, { key: 'Escape' });
		expect(x.value).toBe(before);
		await fireEvent.mouseUp(document);
		expect(placement.onValueChange).toHaveBeenLastCalledWith(['rotation'], from);
		expect(placement.onValueChangeEnd).not.toHaveBeenCalled();
	});

	it('gives a rotation given up with Escape back as the app set it meanwhile', async () => {
		const placement = setup('Placement', {
			value: { ...values.Placement, rotation: { x: 0, y: 0, z: 0, w: 1 } }
		});
		const rotation = placement.row('Rotation');
		const angle = (name: string) =>
			(rotation.getByRole('spinbutton', { name }) as HTMLInputElement).value;
		await pressScrubber(rotation.getByText('X'));
		await moveScrubber(5);
		expect(angle('X')).toBe('5');
		// A quarter turn about X.
		const quarter = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
		await placement.rerender({ value: { ...values.Placement, rotation: quarter } });
		await fireEvent.keyDown(document.body, { key: 'Escape' });
		await fireEvent.mouseUp(document);
		expect(placement.onValueChange).toHaveBeenLastCalledWith(['rotation'], quarter);
		expect(placement.onValueChangeEnd).not.toHaveBeenCalled();
		expect([angle('X'), angle('Y'), angle('Z')]).toEqual(['90', '0', '0']);
	});

	it('gives a rotation given up with Escape back as it was in an app that writes late', async () => {
		const from = { x: 0, y: 0, z: 0, w: 1 };
		const placement = setup('Placement', { value: { ...values.Placement, rotation: from } });
		const rotation = placement.row('Rotation');
		await pressScrubber(rotation.getByText('X'));
		await moveScrubber(3);
		const [first] = placement.onValueChange.mock.calls;
		await placement.rerender({ value: { ...values.Placement, rotation: first[1] } });
		await moveScrubber(2);
		await fireEvent.keyDown(document.body, { key: 'Escape' });
		expect(placement.onValueChange).toHaveBeenLastCalledWith(['rotation'], from);
	});

	it('gives a rotation given up with Escape back as it was in an app that snaps it', async () => {
		// Half a turn about X, by an angle read back with an opposite sign.
		const from = { x: -1, y: 0, z: 0, w: 0 };
		const placement = setup('Placement', { value: { ...values.Placement, rotation: from } });
		const snapped = { x: 0.8, y: 0, z: 0, w: 0.6 };
		placement.onValueChange.mockImplementation(() => {
			void placement.rerender({ value: { ...values.Placement, rotation: snapped } });
		});
		const rotation = placement.row('Rotation');
		await pressScrubber(rotation.getByText('X'));
		await moveScrubber(3);
		await fireEvent.keyDown(document.body, { key: 'Escape' });
		expect(placement.onValueChange).toHaveBeenLastCalledWith(['rotation'], from);
	});

	it('gives back the rotation of a drag that ends where it began, then shows the next one', async () => {
		// Half a turn about X, by an angle read back with an opposite sign.
		const first = { x: -1, y: 0, z: 0, w: 0 };
		const placement = setup('Placement', { value: { ...values.Placement, rotation: first } });
		const rotation = placement.row('Rotation');
		await scrub(rotation.getByText('X'), [1, -1]);
		expect(placement.onValueChange).toHaveBeenLastCalledWith(['rotation'], first);
		expect(placement.onValueChangeEnd).not.toHaveBeenCalled();
		// A half turn about Z.
		await placement.rerender({
			value: { ...values.Placement, rotation: { x: 0, y: 0, z: 1, w: 0 } }
		});
		const angle = (name: string) =>
			(rotation.getByRole('spinbutton', { name }) as HTMLInputElement).value;
		expect([angle('X'), angle('Y'), angle('Z')]).toEqual(['0', '0', '180']);
	});

	it("names a list's elements and their controls by the list, however nested", () => {
		const [mass] = componentNamed('Body').fields.filter((field) => field.name === 'mass');
		const { getByRole } = render(PropertyGrid, {
			fields: [{ ...mass, type: { kind: 'list', element: { kind: 'list', element: mass.type } } }],
			types,
			value: { mass: [[1], [2, 3]] },
			labels,
			onValueChangeEnd: vi.fn()
		});
		expect(getByRole('group', { name: 'Mass 2' })).toBeTruthy();
		expect(getByRole('button', { name: 'Add to Mass 2' })).toBeTruthy();
		expect(getByRole('button', { name: 'Remove 2 from Mass 2' })).toBeTruthy();
		expect(getByRole('spinbutton', { name: 'Mass 2 2' })).toHaveProperty('value', '3');
	});

	it('requires the names of its icon-only buttons', () => {
		const { add, ...withoutAdd } = labels;
		const { remove, ...withoutRemove } = labels;
		// @ts-expect-error the add buttons' names, their tooltips, are required.
		const noAdd: PropertyGridLabels = withoutAdd;
		// @ts-expect-error the remove buttons' names, their tooltips, are required.
		const noRemove: PropertyGridLabels = withoutRemove;
		expect([add('Tags'), remove('Tags', '1')]).toEqual(['Add to Tags', 'Remove 1 from Tags']);
		expect([noAdd.mixed, noRemove.mixed]).toEqual(['Mixed', 'Mixed']);
	});

	it('turns every editor off when disabled, with no add or remove button', () => {
		const { row, container } = setup('Spawner', { disabled: true });
		for (const input of container.querySelectorAll('input:not([hidden])')) {
			expect((input as HTMLInputElement).disabled).toBe(true);
		}
		const slider = row('Most copies').getByRole('slider');
		expect(slider.getAttribute('aria-disabled')).toBe('true');
		expect(row('Tags').queryAllByRole('button')).toHaveLength(0);
	});

	it("opens a field's tooltip while its editor holds the keyboard's focus", async () => {
		const user = userEvent.setup();
		const { getByRole, rowElement } = setup('Spawner');
		const label = rowElement('Name').querySelector('[data-slot=property-label]') as HTMLElement;
		const tooltip = () => {
			const id = label.getAttribute('aria-describedby');
			return id ? document.getElementById(id) : null;
		};
		await user.tab();
		expect(document.activeElement).toBe(getByRole('textbox', { name: 'Name' }));
		expect(tooltip()?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
			'The name shown in the hierarchy.'
		);
		expect(tooltip()?.closest('[data-state]')?.getAttribute('data-state')).toBe('open');
	});

	it("shows a label cut short in another window's document", async () => {
		vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1);
		const frame = document.body.appendChild(document.createElement('iframe'));
		const own = frame.contentDocument!;
		const [name] = componentNamed('Spawner').fields;
		render(PropertyGrid, {
			target: own.body,
			props: {
				fields: [{ ...name, description: undefined }],
				types,
				value: values.Spawner,
				labels
			}
		});
		const label = own.querySelector('[data-slot=property-label]')!;
		await fireEvent.pointerOver(label);
		await fireEvent.pointerEnter(label);
		await waitFor(() =>
			expect(document.querySelector('[data-slot=tooltip-content]')?.textContent).toContain('Name')
		);
		frame.remove();
	});

	it('opens no tooltip when a press focuses the editor', async () => {
		const user = userEvent.setup();
		const { getByRole, rowElement } = setup('Spawner');
		await user.click(getByRole('textbox', { name: 'Name' }));
		const label = rowElement('Name').querySelector('[data-slot=property-label]');
		const id = label?.getAttribute('aria-describedby');
		const content = id ? document.getElementById(id)?.closest('[data-state]') : null;
		expect(content?.getAttribute('data-state') ?? 'closed').toBe('closed');
	});

	it("takes a value typed by an interface, as a generated component's type is", () => {
		interface PlacementValue {
			readonly position: { readonly x: number; readonly y: number; readonly z: number };
			readonly rotation: {
				readonly x: number;
				readonly y: number;
				readonly z: number;
				readonly w: number;
			};
			readonly scale: { readonly x: number; readonly y: number; readonly z: number };
		}
		const placement: PlacementValue = {
			position: { x: 1, y: 2, z: 3 },
			rotation: { x: 0, y: 0, z: 0, w: 1 },
			scale: { x: 1, y: 1, z: 1 }
		};
		const { row } = setup('Placement', { value: placement });
		expect(row('Position').getByRole('spinbutton', { name: 'Z' })).toHaveProperty('value', '3');
	});

	it('turns off the checkbox of an optional that has no default, until the app sets it', async () => {
		const fields = [
			{
				name: 'effect',
				label: 'Effect',
				description: '',
				type: { kind: 'optional', inner: { kind: 'named', name: 'Effect' } },
				unit: null,
				min: null,
				max: null
			}
		] as const;
		const effectTypes = {
			Effect: {
				kind: 'struct',
				fields: [
					{
						name: 'preset',
						label: 'Preset',
						description: '',
						type: { kind: 'document', document: 'particlePreset' },
						unit: null,
						min: null,
						max: null
					}
				]
			}
		} as const;
		const onValueChangeEnd = vi.fn();
		const unset = render(PropertyGrid, {
			fields,
			types: effectTypes,
			value: { effect: null },
			labels,
			onValueChangeEnd
		});
		const box = unset.getByRole('checkbox', { name: 'Use Effect' });
		expect(box.closest('[data-part=root]')?.hasAttribute('data-disabled')).toBe(true);
		unset.unmount();
		// Set by the app, it can still be emptied.
		const set = render(PropertyGrid, {
			fields,
			types: effectTypes,
			value: { effect: { preset: 'sparks' } },
			labels,
			onValueChangeEnd
		});
		await fireEvent.click(set.getByRole('checkbox', { name: 'Use Effect' }));
		expect(onValueChangeEnd).toHaveBeenCalledExactlyOnceWith(['effect'], null);
	});
});

/**
 * Tests of `PropertyGrid` against the example schema (`src/routes/property-schema.ts`), a
 * hand-written module of the shape a schema generator writes, passed as it is: each type's editor
 * and the path and value of each change it commits (vectors by axis, a rotation as Euler angles,
 * worked out by hand; a colour typed as hex, and one without opacity), optionals set and emptied,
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
import PropertyGrid from './PropertyGrid.svelte';
import type { CustomEditor, PropertyGridLabels } from './context';
import type { PropertyPath } from './metadata';

const labels: PropertyGridLabels = {
	mixed: 'Mixed',
	scriptWritable: 'Scripts can change it.',
	scriptReadOnly: 'Scripts can only read it.',
	editorOnly: 'Editor only.',
	unit: (unit) => ({ metres: 'm', lumens: 'lm' })[unit] ?? unit,
	axes: { x: 'X', y: 'Y', z: 'Z' },
	layer: (layer) => `Layer ${layer}`,
	set: (label) => `Use ${label}`,
	add: (label) => `Add to ${label}`,
	element: (index) => `${index + 1}`,
	remove: (list, element) => `Remove ${element} from ${list}`,
	color: {
		trigger: 'Choose a colour',
		area: 'Saturation and brightness',
		areaRoleDescription: '2D slider',
		areaValue: (saturation, brightness) => `${saturation}, ${brightness}`,
		hue: 'Hue',
		hueValue: (hue) => `${hue}`,
		alpha: 'Opacity',
		alphaValue: (alpha) => `${alpha}`,
		hex: 'Hex',
		swatch: (color) => color,
		formats: 'Values',
		format: (format) => format,
		copy: (value) => value
	}
};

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

describe('PropertyGrid', () => {
	it('labels each field, through translate', () => {
		const { container } = setup('Lamp', { translate: (text) => text.toUpperCase() });
		const names = [...container.querySelectorAll<HTMLElement>('[data-slot=property-row]')]
			.map((group) => group.getAttribute('aria-labelledby'))
			.map((id) => document.getElementById(id!)?.textContent?.trim());
		expect(names).toEqual(['ENABLED', 'COLOUR', 'INTENSITY', 'RANGE', 'SHADOWS']);
	});

	it("describes each field with its description and what scripts may do, and the editor's own", () => {
		const { rowElement } = setup('Spawner');
		const description = (label: string) => {
			const id = rowElement(label).getAttribute('aria-describedby');
			return document.getElementById(id!)?.textContent?.replace(/\s+/g, ' ').trim();
		};
		expect(description('Most copies')).toBe(
			'The most copies alive at once. Scripts can change it.'
		);
		expect(description('Note')).toBe(
			'A note for the people editing the game. Scripts can only read it. Editor only.'
		);
	});

	it("draws the marks of each row at its end, from the row's path", () => {
		const rowEnd = createRawSnippet<[PropertyPath]>((path) => ({
			render: () => `<i>${JSON.stringify(path())}</i>`
		}));
		const marks = (container: HTMLElement) =>
			[...container.querySelectorAll('[data-slot=property-row]')].map(
				(row) => row.querySelector(':scope > [data-slot=property-line] i')?.textContent
			);
		// An enum's variant's field and a struct's fields are nested rows.
		expect(marks(setup('Body', { rowEnd }).container)).toEqual([
			'["motion"]',
			'["mass"]',
			'["layers"]',
			'["shape"]',
			'["shape","half_extents"]',
			'["turn_lock"]',
			'["turn_lock","x"]',
			'["turn_lock","y"]'
		]);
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
					description: '',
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
		for (const input of container.querySelectorAll('input')) expect(input.disabled).toBe(true);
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
			'The name shown in the hierarchy. Scripts can change it.'
		);
		expect(tooltip()?.closest('[data-state]')?.getAttribute('data-state')).toBe('open');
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
				access: 'writable',
				editorOnly: false,
				replicated: true,
				unit: null,
				min: null,
				max: null
			}
		] as const;
		const effectTypes = {
			Effect: {
				kind: 'struct',
				description: '',
				fields: [
					{
						name: 'preset',
						label: 'Preset',
						description: '',
						type: { kind: 'document', document: 'particlePreset' },
						access: 'writable',
						editorOnly: false,
						replicated: true,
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

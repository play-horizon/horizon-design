/**
 * Tests of the property grid's values: each type's default, an enum's values of both shapes,
 * which kinds go to the app's editor, and a quaternion as Euler angles and back (worked out by hand
 * from the half-angle products), and which quaternions are one rotation.
 * @module
 */
import { describe, expect, it } from 'vitest';
import type { NamedTypes } from './metadata';
import {
	defaultValue,
	eulerFromQuaternion,
	isSameRotation,
	isCustom,
	quaternionFromEuler,
	variantName,
	variantValue
} from './values';

const types: NamedTypes = {
	Shape: {
		kind: 'enum',
		description: '',
		variants: [
			{ name: 'Point', label: 'Point', description: '', fields: [] },
			{
				name: 'Sphere',
				label: 'Sphere',
				description: '',
				fields: [
					{
						name: 'radius',
						label: 'Radius',
						description: '',
						type: { kind: 'float' },
						access: 'writable',
						editorOnly: false,
						replicated: true,
						unit: 'metres',
						min: 0.5,
						max: null
					}
				]
			}
		]
	},
	Blend: {
		kind: 'enum',
		description: '',
		variants: [
			{ name: 'Alpha', label: 'Alpha', description: '', fields: [] },
			{ name: 'Add', label: 'Add', description: '', fields: [] }
		]
	},
	Link: {
		kind: 'enum',
		description: '',
		variants: [
			{
				name: 'Target',
				label: 'Target',
				description: '',
				fields: [
					{
						name: 'target',
						label: 'Target',
						description: '',
						type: { kind: 'object' },
						access: 'writable',
						editorOnly: false,
						replicated: true,
						unit: null,
						min: null,
						max: null
					}
				]
			}
		]
	},
	Emitter: {
		kind: 'struct',
		description: '',
		fields: [
			{
				name: 'enabled',
				label: 'Enabled',
				description: '',
				type: { kind: 'bool' },
				access: 'writable',
				editorOnly: false,
				replicated: true,
				unit: null,
				min: null,
				max: null
			},
			{
				name: 'shape',
				label: 'Shape',
				description: '',
				type: { kind: 'named', name: 'Shape' },
				access: 'writable',
				editorOnly: false,
				replicated: true,
				unit: null,
				min: null,
				max: null
			}
		]
	}
};

/** Each number rounded to 6 decimals, so the trigonometry's last bits don't count. */
function rounded<T extends object>(value: T): T {
	return Object.fromEntries(
		Object.entries(value).map(([key, number]) => [key, Math.round(number * 1e6) / 1e6 + 0])
	) as T;
}

describe('defaultValue', () => {
	it('makes each simple type', () => {
		expect(defaultValue({ kind: 'bool' }, types)).toEqual({ value: false });
		expect(defaultValue({ kind: 'count' }, types)).toEqual({ value: 0 });
		expect(defaultValue({ kind: 'layers' }, types)).toEqual({ value: 0 });
		expect(defaultValue({ kind: 'label' }, types)).toEqual({ value: '' });
		expect(defaultValue({ kind: 'vec3' }, types)).toEqual({ value: { x: 0, y: 0, z: 0 } });
		expect(defaultValue({ kind: 'quat' }, types)).toEqual({ value: { x: 0, y: 0, z: 0, w: 1 } });
		expect(defaultValue({ kind: 'color' }, types)).toEqual({ value: { r: 1, g: 1, b: 1, a: 1 } });
		expect(
			defaultValue({ kind: 'optional', inner: { kind: 'asset', asset: 'mesh' } }, types)
		).toEqual({ value: null });
		expect(defaultValue({ kind: 'list', element: { kind: 'object' } }, types)).toEqual({
			value: []
		});
	});

	it("brings a number's 0 into the field's range", () => {
		expect(defaultValue({ kind: 'float' }, types, { min: 0.5, max: null })).toEqual({ value: 0.5 });
		expect(defaultValue({ kind: 'float' }, types, { min: -10, max: -2 })).toEqual({ value: -2 });
		expect(defaultValue({ kind: 'float' }, types, { min: -1, max: 1 })).toEqual({ value: 0 });
	});

	it("makes no value of the app's own kinds", () => {
		for (const kind of ['object', 'image', 'text', 'typeDescription', 'encodedValue'] as const) {
			expect(defaultValue({ kind }, types)).toBeNull();
		}
		expect(defaultValue({ kind: 'document', document: 'material' }, types)).toBeNull();
	});

	it('makes a struct from its fields, and an enum from its first variant that can be made', () => {
		expect(defaultValue({ kind: 'named', name: 'Emitter' }, types)).toEqual({
			value: { enabled: false, shape: { kind: 'Point' } }
		});
		expect(defaultValue({ kind: 'named', name: 'Blend' }, types)).toEqual({ value: 'Alpha' });
		// Its one variant names an object, which has no default.
		expect(defaultValue({ kind: 'named', name: 'Link' }, types)).toBeNull();
		expect(defaultValue({ kind: 'named', name: 'Missing' }, types)).toBeNull();
	});
});

describe('enum values', () => {
	it("makes a variant's value of either shape, its fields at their defaults", () => {
		const shape = types.Shape;
		const blend = types.Blend;
		if (shape.kind !== 'enum' || blend.kind !== 'enum') throw new Error('enums expected');
		expect(variantValue(shape.variants, shape.variants[1], types)).toEqual({
			value: { kind: 'Sphere', radius: 0.5 }
		});
		expect(variantValue(blend.variants, blend.variants[1], types)).toEqual({ value: 'Add' });
	});

	it("reads a value's variant", () => {
		expect(variantName('Add')).toBe('Add');
		expect(variantName({ kind: 'Sphere', radius: 2 })).toBe('Sphere');
		expect(variantName(null)).toBeNull();
		expect(variantName({ radius: 2 })).toBeNull();
	});
});

describe('isCustom', () => {
	it("hands the app's own kinds, and optionals of them, to the app", () => {
		expect(isCustom({ kind: 'asset', asset: 'mesh' })).toBe(true);
		expect(isCustom({ kind: 'optional', inner: { kind: 'object' } })).toBe(true);
		expect(isCustom({ kind: 'optional', inner: { kind: 'float' } })).toBe(false);
		expect(isCustom({ kind: 'list', element: { kind: 'object' } })).toBe(false);
		expect(isCustom({ kind: 'vec3' })).toBe(false);
	});
});

// sin 45° = cos 45° = √½ ≈ 0.707107.
const half = Math.SQRT1_2;

describe('Euler angles', () => {
	it('reads a turn about one axis', () => {
		expect(rounded(eulerFromQuaternion({ x: 0, y: half, z: 0, w: half }))).toEqual({
			x: 0,
			y: 90,
			z: 0
		});
		expect(rounded(eulerFromQuaternion({ x: half, y: 0, z: 0, w: half }))).toEqual({
			x: 90,
			y: 0,
			z: 0
		});
		expect(rounded(eulerFromQuaternion({ x: 0, y: 0, z: half, w: half }))).toEqual({
			x: 0,
			y: 0,
			z: 90
		});
	});

	it('turns yaw, then pitch, then roll', () => {
		// qy(90°) · qx(90°) = (0, √½, 0, √½) · (√½, 0, 0, √½) = (½, ½, −½, ½).
		expect(rounded(quaternionFromEuler({ x: 90, y: 90, z: 0 }))).toEqual({
			x: 0.5,
			y: 0.5,
			z: -0.5,
			w: 0.5
		});
		// qy(90°) · qz(90°) = (0, √½, 0, √½) · (0, 0, √½, √½) = (½, ½, ½, ½).
		expect(rounded(quaternionFromEuler({ x: 0, y: 90, z: 90 }))).toEqual({
			x: 0.5,
			y: 0.5,
			z: 0.5,
			w: 0.5
		});
		expect(rounded(eulerFromQuaternion({ x: 0.5, y: 0.5, z: 0.5, w: 0.5 }))).toEqual({
			x: 0,
			y: 90,
			z: 90
		});
	});

	it('gives the whole turn as yaw at a pitch of 90°', () => {
		// (½, ½, −½, ½) is yaw 90° then pitch 90°; at that pitch, roll turns about yaw's axis.
		expect(rounded(eulerFromQuaternion({ x: 0.5, y: 0.5, z: -0.5, w: 0.5 }))).toEqual({
			x: 90,
			y: 90,
			z: 0
		});
	});

	it('reads back the angles it turned', () => {
		const angles = { x: 30, y: -45, z: 60 };
		expect(rounded(eulerFromQuaternion(quaternionFromEuler(angles)))).toEqual(angles);
	});
});

describe('isSameRotation', () => {
	const turned = { x: 0, y: 0.6, z: 0, w: 0.8 };

	it('takes a quaternion, its opposite and its single-precision rounding for one rotation', () => {
		expect(isSameRotation(turned, { x: 0, y: -0.6, z: 0, w: -0.8 })).toBe(true);
		expect(isSameRotation(turned, { ...turned, y: Math.fround(0.6), w: Math.fround(0.8) })).toBe(
			true
		);
	});

	it('tells rotations a hundredth of a degree apart', () => {
		const half = (0.01 * Math.PI) / 360;
		const apart = { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) };
		expect(isSameRotation({ x: 0, y: 0, z: 0, w: 1 }, apart)).toBe(false);
	});
});

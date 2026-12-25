/**
 * The values `PropertyGrid` makes and converts: a type's default value (for an optional turned on,
 * a list's new element and an enum's new variant), the enum values of both shapes, a quaternion as
 * Euler angles in degrees and back.
 * @module
 */
import type { FieldMetadata, NamedTypes, TypeMetadata, VariantMetadata } from './metadata';

/** The kinds the grid hands to the app's `custom` editor: their values are the app's own. */
const customKinds = new Set<TypeMetadata['kind']>([
	'object',
	'asset',
	'document',
	'image',
	'text',
	'typeDescription',
	'encodedValue'
]);

/**
 * Whether the grid hands a value of `type` to the app's `custom` editor: one of the app's own
 * kinds, or an optional of one (the app's editor offers "none" itself).
 */
export function isCustom(type: TypeMetadata): boolean {
	if (type.kind === 'optional') return customKinds.has(type.inner.kind);
	return customKinds.has(type.kind);
}

/**
 * A new value of `type`, wrapped (`{ value }`), or `null` when none can be made: a value of the
 * app's own kinds (an object, an asset…) has no default. Numbers start at 0, raised or lowered into
 * the field's range; a quaternion is no rotation; a colour opaque white; an optional is `null`, a
 * list empty; a struct holds each field's default; an enum is its first variant that can be made.
 */
export function defaultValue(
	type: TypeMetadata,
	types: NamedTypes,
	field?: Pick<FieldMetadata, 'min' | 'max'>
): { value: unknown } | null {
	switch (type.kind) {
		case 'bool':
			return { value: false };
		case 'count':
		case 'float':
			return { value: Math.min(Math.max(0, field?.min ?? 0), field?.max ?? Infinity) };
		case 'layers':
			return { value: 0 };
		case 'string':
		case 'label':
			return { value: '' };
		case 'vec3':
			return { value: { x: 0, y: 0, z: 0 } };
		case 'quat':
			return { value: { x: 0, y: 0, z: 0, w: 1 } };
		case 'color':
			return { value: { r: 1, g: 1, b: 1, a: 1 } };
		case 'optional':
			return { value: null };
		case 'list':
			return { value: [] };
		case 'named': {
			const named = types[type.name];
			if (!named) return null;
			if (named.kind === 'struct') return fieldsDefault(named.fields, types);
			for (const variant of named.variants) {
				const made = variantValue(named.variants, variant, types);
				if (made) return made;
			}
			return null;
		}
		case 'object':
		case 'asset':
		case 'document':
		case 'image':
		case 'text':
		case 'typeDescription':
		case 'encodedValue':
			return null;
	}
}

/** An object of each field's default value, or `null` when one of them can't be made. */
function fieldsDefault(
	fields: readonly FieldMetadata[],
	types: NamedTypes
): { value: Record<string, unknown> } | null {
	const value: Record<string, unknown> = {};
	for (const field of fields) {
		const made = defaultValue(field.type, types, field);
		if (!made) return null;
		value[field.name] = made.value;
	}
	return { value };
}

/** Whether an enum's values are its variants' names: no variant has a field. */
export function isPlainEnum(variants: readonly VariantMetadata[]): boolean {
	return variants.every((variant) => variant.fields.length === 0);
}

/**
 * The value of `variant`, its fields at their defaults: its name for a plain enum, otherwise
 * `{ kind, …fields }`; `null` when one of its fields can't be made.
 */
export function variantValue(
	variants: readonly VariantMetadata[],
	variant: VariantMetadata,
	types: NamedTypes
): { value: unknown } | null {
	if (isPlainEnum(variants)) return { value: variant.name };
	const fields = fieldsDefault(variant.fields, types);
	return fields && { value: { kind: variant.name, ...fields.value } };
}

/** The name of the variant an enum value holds, or `null` for a value of neither shape. */
export function variantName(value: unknown): string | null {
	if (typeof value === 'string') return value;
	if (typeof value === 'object' && value !== null && 'kind' in value) {
		return typeof value.kind === 'string' ? value.kind : null;
	}
	return null;
}

/** A unit quaternion. */
export interface Quaternion {
	x: number;
	y: number;
	z: number;
	w: number;
}

/** Whether two rotations are the same, up to rounding (a quaternion and its opposite are). */
export function isSameRotation(first: Quaternion, second: Quaternion): boolean {
	const { x, y, z, w } = second;
	const sign = first.x * x + first.y * y + first.z * z + first.w * w < 0 ? -1 : 1;
	return (['x', 'y', 'z', 'w'] as const).every(
		(part) => Math.abs(first[part] - sign * second[part]) < 1e-6
	);
}

/** Euler angles in degrees, about each axis. */
export interface EulerAngles {
	x: number;
	y: number;
	z: number;
}

const degrees = 180 / Math.PI;

/**
 * The Euler angles of a rotation, in degrees, in the order the grid edits them: a turn of `y`
 * about the Y axis (yaw), then `x` about the turned X axis (pitch), then `z` about the turned Z
 * axis (roll), the intrinsic Y-X-Z order (`q = qy · qx · qz`). Pitch is from −90 to 90; at ±90,
 * where yaw and roll turn about the same axis, the whole turn is given as yaw and roll is 0.
 */
export function eulerFromQuaternion({ x, y, z, w }: Quaternion): EulerAngles {
	// The rotation matrix's entries the angles are read from.
	const m02 = 2 * (x * z + y * w);
	const m22 = 1 - 2 * (x * x + y * y);
	const m12 = 2 * (y * z - x * w);
	const m10 = 2 * (x * y + z * w);
	const m11 = 1 - 2 * (x * x + z * z);
	const pitch = Math.asin(Math.min(1, Math.max(-1, -m12)));
	if (Math.abs(m12) > 1 - 1e-9) {
		const m00 = 1 - 2 * (y * y + z * z);
		const m20 = 2 * (x * z - y * w);
		return { x: pitch * degrees, y: Math.atan2(-m20, m00) * degrees, z: 0 };
	}
	return {
		x: pitch * degrees,
		y: Math.atan2(m02, m22) * degrees,
		z: Math.atan2(m10, m11) * degrees
	};
}

/** The rotation of Euler angles in degrees, in `eulerFromQuaternion`'s order. */
export function quaternionFromEuler(angles: EulerAngles): Quaternion {
	const half = (angle: number) => angle / degrees / 2;
	const [sx, cx] = [Math.sin(half(angles.x)), Math.cos(half(angles.x))];
	const [sy, cy] = [Math.sin(half(angles.y)), Math.cos(half(angles.y))];
	const [sz, cz] = [Math.sin(half(angles.z)), Math.cos(half(angles.z))];
	// qy · qx · qz, multiplied out.
	return {
		x: cy * sx * cz + sy * cx * sz,
		y: sy * cx * cz - cy * sx * sz,
		z: cy * cx * sz - sy * sx * cz,
		w: cy * cx * cz + sy * sx * sz
	};
}

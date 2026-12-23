/**
 * The schema metadata `PropertyGrid` renders: the fields of a component (or of any struct), each
 * with its label, description, type, unit and range, and the structs and enums the fields name, by
 * name. It is plain data, generated from a schema by the app, and passed to the grid as it is.
 *
 * Each type has one value shape, which the grid reads and writes:
 *
 * | Type | Value |
 * | --- | --- |
 * | `bool` | a boolean |
 * | `count` | a whole number from 0 to 2³² − 1 |
 * | `float` | a finite number |
 * | `layers` | a 32-bit mask, a number: layer 1 is bit 0 |
 * | `string`, `label` | a string (a label is a short name, on one line) |
 * | `vec3` | `{ x, y, z }` |
 * | `quat` | `{ x, y, z, w }`, a unit quaternion, edited as Euler angles in degrees |
 * | `color` | `{ r, g, b, a }`, sRGB channels and alpha from 0 to 1 (alpha always 1 once edited, when the type says `opacity: false`) |
 * | `optional` | the inner type's value, or `null` |
 * | `list` | an array of the element type's values |
 * | `named` struct | an object holding each field's value under the field's `name` |
 * | `named` enum | the variant's `name` when no variant has fields; otherwise `{ kind, …fields }`, `kind` the variant's `name` |
 * | `object`, `asset`, `document`, `image`, `text`, `typeDescription`, `encodedValue` | the app's own: the grid hands these fields to the app's `custom` editor |
 * @module
 */

/** A field's type, as the grid edits it. */
export type TypeMetadata =
	| { readonly kind: 'bool' | 'count' | 'float' | 'string' | 'label' | 'text' }
	| { readonly kind: 'vec3' | 'quat' | 'layers' | 'object' | 'image' }
	/** `opacity: false` says the colour's opacity means nothing: it is edited without it, opaque. */
	| { readonly kind: 'color'; readonly opacity?: boolean }
	| { readonly kind: 'typeDescription' | 'encodedValue' }
	| { readonly kind: 'asset'; readonly asset: string }
	| { readonly kind: 'document'; readonly document: string }
	| { readonly kind: 'optional'; readonly inner: TypeMetadata }
	| { readonly kind: 'list'; readonly element: TypeMetadata }
	| { readonly kind: 'named'; readonly name: string };

/** A field of a component, of a struct or of a variant's payload. */
export interface FieldMetadata {
	/** The field's key in its owner's value. */
	readonly name: string;
	/** The field's label, in the schema's language: the grid shows it through `translate`. */
	readonly label: string;
	/** What the field does, in the schema's language, shown in the field's tooltip. */
	readonly description: string;
	readonly type: TypeMetadata;
	/** Whether the game's scripts may change the field, or only read it. */
	readonly access: 'readOnly' | 'writable';
	/** Whether the field exists only in the editor, and is left out of a published game. */
	readonly editorOnly: boolean;
	/** Whether the field's value is sent to every player (not shown by the grid). */
	readonly replicated: boolean;
	/** The unit of a number, in camel case (`metresPerSecond`), shown through `labels.unit`. */
	readonly unit: string | null;
	/** The lowest value of a number. */
	readonly min: number | null;
	/** The highest value of a number. */
	readonly max: number | null;
}

/** A struct or an enum the fields name, by its name in the `types` record. */
export type NamedTypeMetadata =
	| {
			readonly kind: 'struct';
			readonly description: string;
			readonly fields: readonly FieldMetadata[];
	  }
	| {
			readonly kind: 'enum';
			readonly description: string;
			readonly variants: readonly VariantMetadata[];
	  };

/** A variant of an enum, with the fields of its payload (none for a plain choice). */
export interface VariantMetadata {
	/** The variant's name, its value (or its value's `kind`). */
	readonly name: string;
	/** The variant's label, in the schema's language, shown through `translate`. */
	readonly label: string;
	readonly description: string;
	readonly fields: readonly FieldMetadata[];
}

/** The structs and enums the fields name, by name. */
export type NamedTypes = Readonly<Record<string, NamedTypeMetadata>>;

/**
 * Where a value is, from the grid's `value`: field names, list indices, and for a vector field
 * edited one axis at a time, the axis (`['position', 'x']`).
 */
export type PropertyPath = readonly (string | number)[];

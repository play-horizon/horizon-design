/**
 * An example schema for `PropertyGrid`, hand-written as a schema generator writes it: the type
 * declarations of the generated module, then every component and every struct and enum they name,
 * as JSON-like data. The docs page shows its components, and the grid's tests render them, passing
 * the data as it is, so a generated module of this shape type-checks against the grid's props
 * without any conversion. The values are an object's, one record per component.
 * @module
 */

/** A field's type, as the inspector edits it. */
export type TypeMetadata =
	| { readonly kind: 'bool' | 'count' | 'float' | 'string' | 'label' | 'text' }
	| { readonly kind: 'vec3' | 'quat' | 'color' | 'layers' | 'object' | 'image' }
	| { readonly kind: 'typeDescription' | 'encodedValue' }
	| { readonly kind: 'asset'; readonly asset: string }
	| { readonly kind: 'document'; readonly document: string }
	| { readonly kind: 'optional'; readonly inner: TypeMetadata }
	| { readonly kind: 'list'; readonly element: TypeMetadata }
	| { readonly kind: 'named'; readonly name: string };

/** A field of a component, of a struct or of a variant's payload. */
export interface FieldMetadata {
	readonly name: string;
	readonly label: string;
	readonly description: string;
	readonly type: TypeMetadata;
	readonly access: 'readOnly' | 'writable';
	readonly editorOnly: boolean;
	readonly replicated: boolean;
	readonly unit: string | null;
	readonly min: number | null;
	readonly max: number | null;
}

/** A component. */
export interface ComponentMetadata {
	readonly name: string;
	readonly group: 'core' | 'rendering' | 'physics';
	readonly description: string;
	readonly fields: readonly FieldMetadata[];
}

/** A struct or an enum the fields name. */
export type NamedTypeMetadata =
	| {
			readonly kind: 'struct';
			readonly description: string;
			readonly fields: readonly FieldMetadata[];
	  }
	| {
			readonly kind: 'enum';
			readonly description: string;
			readonly variants: readonly {
				readonly name: string;
				readonly label: string;
				readonly description: string;
				readonly fields: readonly FieldMetadata[];
			}[];
	  };

/** Every component. */
export const components: readonly ComponentMetadata[] = [
	{
		name: 'Placement',
		group: 'core',
		description: 'Where the object is, relative to its parent.',
		fields: [
			{
				access: 'writable',
				description: 'The position, in metres.',
				editorOnly: false,
				label: 'Position',
				max: null,
				min: null,
				name: 'position',
				replicated: true,
				type: { kind: 'vec3' },
				unit: 'metres'
			},
			{
				access: 'writable',
				description: 'The rotation; shown as Euler angles.',
				editorOnly: false,
				label: 'Rotation',
				max: null,
				min: null,
				name: 'rotation',
				replicated: true,
				type: { kind: 'quat' },
				unit: null
			},
			{
				access: 'writable',
				description: 'The scale along each axis.',
				editorOnly: false,
				label: 'Scale',
				max: null,
				min: null,
				name: 'scale',
				replicated: true,
				type: { kind: 'vec3' },
				unit: null
			}
		]
	},
	{
		name: 'Lamp',
		group: 'rendering',
		description: 'A light shining in every direction.',
		fields: [
			{
				access: 'writable',
				description: 'Whether the lamp shines.',
				editorOnly: false,
				label: 'Enabled',
				max: null,
				min: null,
				name: 'enabled',
				replicated: true,
				type: { kind: 'bool' },
				unit: null
			},
			{
				access: 'writable',
				description: "The light's colour.",
				editorOnly: false,
				label: 'Colour',
				max: null,
				min: null,
				name: 'colour',
				replicated: true,
				type: { kind: 'color' },
				unit: null
			},
			{
				access: 'writable',
				description: 'How bright the lamp is.',
				editorOnly: false,
				label: 'Intensity',
				max: 100000,
				min: 0,
				name: 'intensity',
				replicated: true,
				type: { kind: 'float' },
				unit: 'lumens'
			},
			{
				access: 'writable',
				description: 'How far the light reaches; without it, as far as its intensity carries.',
				editorOnly: false,
				label: 'Range',
				max: null,
				min: 0,
				name: 'range',
				replicated: true,
				type: { kind: 'optional', inner: { kind: 'float' } },
				unit: 'metres'
			},
			{
				access: 'readOnly',
				description: 'Whether the lamp casts shadows.',
				editorOnly: false,
				label: 'Shadows',
				max: null,
				min: null,
				name: 'shadows',
				replicated: true,
				type: { kind: 'bool' },
				unit: null
			}
		]
	},
	{
		name: 'Body',
		group: 'physics',
		description: 'Makes the object a physics body.',
		fields: [
			{
				access: 'writable',
				description: 'How the body moves.',
				editorOnly: false,
				label: 'Motion',
				max: null,
				min: null,
				name: 'motion',
				replicated: true,
				type: { kind: 'named', name: 'Motion' },
				unit: null
			},
			{
				access: 'writable',
				description: "The body's mass.",
				editorOnly: false,
				label: 'Mass',
				max: null,
				min: 0.001,
				name: 'mass',
				replicated: true,
				type: { kind: 'float' },
				unit: 'kilograms'
			},
			{
				access: 'writable',
				description: 'The collision layers the body is on.',
				editorOnly: false,
				label: 'Layers',
				max: null,
				min: null,
				name: 'layers',
				replicated: true,
				type: { kind: 'layers' },
				unit: null
			},
			{
				access: 'writable',
				description: "The body's collision shape.",
				editorOnly: false,
				label: 'Shape',
				max: null,
				min: null,
				name: 'shape',
				replicated: true,
				type: { kind: 'named', name: 'Shape' },
				unit: null
			},
			{
				access: 'readOnly',
				description: 'Stops the body from turning.',
				editorOnly: false,
				label: 'Turn lock',
				max: null,
				min: null,
				name: 'turn_lock',
				replicated: true,
				type: { kind: 'optional', inner: { kind: 'named', name: 'TurnLock' } },
				unit: null
			}
		]
	},
	{
		name: 'Spawner',
		group: 'core',
		description: 'Spawns copies of a prefab.',
		fields: [
			{
				access: 'writable',
				description: 'The name shown in the hierarchy.',
				editorOnly: false,
				label: 'Name',
				max: null,
				min: null,
				name: 'name',
				replicated: true,
				type: { kind: 'label' },
				unit: null
			},
			{
				access: 'writable',
				description: 'The most copies alive at once.',
				editorOnly: false,
				label: 'Most copies',
				max: 500,
				min: 1,
				name: 'most_copies',
				replicated: true,
				type: { kind: 'count' },
				unit: null
			},
			{
				access: 'writable',
				description: 'The prefab spawned.',
				editorOnly: false,
				label: 'Prefab',
				max: null,
				min: null,
				name: 'prefab',
				replicated: true,
				type: { kind: 'optional', inner: { kind: 'document', document: 'prefab' } },
				unit: null
			},
			{
				access: 'readOnly',
				description: 'Free labels for scripts.',
				editorOnly: false,
				label: 'Tags',
				max: null,
				min: null,
				name: 'tags',
				replicated: true,
				type: { kind: 'list', element: { kind: 'label' } },
				unit: null
			},
			{
				access: 'readOnly',
				description: 'A note for the people editing the game.',
				editorOnly: true,
				label: 'Note',
				max: null,
				min: null,
				name: 'note',
				replicated: false,
				type: { kind: 'string' },
				unit: null
			}
		]
	}
];

/** Every struct and enum the components' fields name, by name. */
export const types: Readonly<Record<string, NamedTypeMetadata>> = {
	Motion: {
		kind: 'enum',
		description: 'How a body moves.',
		variants: [
			{ description: 'Never moves.', fields: [], label: 'Static', name: 'Static' },
			{ description: 'Moved by forces.', fields: [], label: 'Dynamic', name: 'Dynamic' },
			{ description: 'Moved by scripts.', fields: [], label: 'Kinematic', name: 'Kinematic' }
		]
	},
	Shape: {
		kind: 'enum',
		description: 'A collision shape.',
		variants: [
			{
				description: 'A box.',
				fields: [
					{
						access: 'writable',
						description: "Half the box's size along each axis.",
						editorOnly: false,
						label: 'Half extents',
						max: null,
						min: null,
						name: 'half_extents',
						replicated: true,
						type: { kind: 'vec3' },
						unit: 'metres'
					}
				],
				label: 'Box',
				name: 'Box'
			},
			{
				description: 'A sphere.',
				fields: [
					{
						access: 'writable',
						description: "The sphere's radius.",
						editorOnly: false,
						label: 'Radius',
						max: null,
						min: 0,
						name: 'radius',
						replicated: true,
						type: { kind: 'float' },
						unit: 'metres'
					}
				],
				label: 'Sphere',
				name: 'Sphere'
			},
			{
				description: 'The shape of a mesh.',
				fields: [
					{
						access: 'writable',
						description: 'The mesh.',
						editorOnly: false,
						label: 'Mesh',
						max: null,
						min: null,
						name: 'mesh',
						replicated: true,
						type: { kind: 'asset', asset: 'mesh' },
						unit: null
					}
				],
				label: 'Mesh',
				name: 'Mesh'
			}
		]
	},
	TurnLock: {
		kind: 'struct',
		description: 'The axes a body may not turn about.',
		fields: [
			{
				access: 'readOnly',
				description: 'Locks turning about X.',
				editorOnly: false,
				label: 'X',
				max: null,
				min: null,
				name: 'x',
				replicated: true,
				type: { kind: 'bool' },
				unit: null
			},
			{
				access: 'readOnly',
				description: 'Locks turning about Y.',
				editorOnly: false,
				label: 'Y',
				max: null,
				min: null,
				name: 'y',
				replicated: true,
				type: { kind: 'bool' },
				unit: null
			}
		]
	}
};

/** An object's value of each component, by component name. */
export const values: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
	Placement: {
		position: { x: 12.5, y: 0, z: -3.25 },
		rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
		scale: { x: 1, y: 1, z: 1 }
	},
	Lamp: {
		enabled: true,
		colour: { r: 1, g: 0.8, b: 0.4, a: 1 },
		intensity: 800,
		range: null,
		shadows: false
	},
	Body: {
		motion: 'Dynamic',
		mass: 2.5,
		layers: 0b101,
		shape: { kind: 'Box', half_extents: { x: 0.5, y: 1, z: 0.5 } },
		turn_lock: { x: true, y: false }
	},
	Spawner: {
		name: 'Coin spawner',
		most_copies: 20,
		prefab: null,
		tags: ['coins', 'level-1'],
		note: ''
	}
};

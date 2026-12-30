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
	readonly description?: string;
	readonly type: TypeMetadata;
	readonly unit: string | null;
	readonly min: number | null;
	readonly max: number | null;
	readonly sliderMax?: number;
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
			readonly fields: readonly FieldMetadata[];
	  }
	| {
			readonly kind: 'enum';
			readonly variants: readonly {
				readonly name: string;
				readonly label: string;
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
				description: 'The position, in metres.',
				label: 'Position',
				max: null,
				min: null,
				name: 'position',
				type: { kind: 'vec3' },
				unit: 'metres'
			},
			{
				description: 'The rotation; shown as Euler angles.',
				label: 'Rotation',
				max: null,
				min: null,
				name: 'rotation',
				type: { kind: 'quat' },
				unit: null
			},
			{
				description: 'The scale along each axis.',
				label: 'Scale',
				max: null,
				min: null,
				name: 'scale',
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
				description: 'Whether the lamp shines.',
				label: 'Enabled',
				max: null,
				min: null,
				name: 'enabled',
				type: { kind: 'bool' },
				unit: null
			},
			{
				description: "The light's colour.",
				label: 'Colour',
				max: null,
				min: null,
				name: 'colour',
				type: { kind: 'color' },
				unit: null
			},
			{
				description: 'How bright the lamp is.',
				label: 'Intensity',
				max: 100000,
				min: 0,
				name: 'intensity',
				type: { kind: 'float' },
				unit: 'lumens'
			},
			{
				description: 'How far the light reaches; without it, as far as its intensity carries.',
				label: 'Range',
				max: null,
				min: 0,
				name: 'range',
				type: { kind: 'optional', inner: { kind: 'float' } },
				unit: 'metres'
			},
			{
				description: 'Whether the lamp casts shadows.',
				label: 'Shadows',
				max: null,
				min: null,
				name: 'shadows',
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
				description: 'How the body moves.',
				label: 'Motion',
				max: null,
				min: null,
				name: 'motion',
				type: { kind: 'named', name: 'Motion' },
				unit: null
			},
			{
				description: "The body's mass.",
				label: 'Mass',
				max: null,
				min: 0.001,
				name: 'mass',
				type: { kind: 'float' },
				unit: 'kilograms'
			},
			{
				description: 'The collision layers the body is on.',
				label: 'Layers',
				max: null,
				min: null,
				name: 'layers',
				type: { kind: 'layers' },
				unit: null
			},
			{
				description: "The body's collision shape.",
				label: 'Shape',
				max: null,
				min: null,
				name: 'shape',
				type: { kind: 'named', name: 'Shape' },
				unit: null
			},
			{
				description: "How much of the body's speed a bounce keeps.",
				label: 'Bounce',
				max: 1,
				min: 0,
				name: 'bounce',
				type: { kind: 'float' },
				unit: null
			},
			{
				label: 'Friction',
				max: null,
				min: 0,
				name: 'friction',
				sliderMax: 1,
				type: { kind: 'float' },
				unit: null
			},
			{
				description: 'The axes the body may not move along.',
				label: 'Locked position',
				max: null,
				min: null,
				name: 'locked_position',
				type: { kind: 'named', name: 'LockedAxes' },
				unit: null
			},
			{
				description: 'Stops the body from turning.',
				label: 'Turn lock',
				max: null,
				min: null,
				name: 'turn_lock',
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
				description: 'The name shown in the hierarchy.',
				label: 'Name',
				max: null,
				min: null,
				name: 'name',
				type: { kind: 'label' },
				unit: null
			},
			{
				description: 'The most copies alive at once.',
				label: 'Most copies',
				max: 500,
				min: 1,
				name: 'most_copies',
				type: { kind: 'count' },
				unit: null
			},
			{
				description: 'The prefab spawned.',
				label: 'Prefab',
				max: null,
				min: null,
				name: 'prefab',
				type: { kind: 'optional', inner: { kind: 'document', document: 'prefab' } },
				unit: null
			},
			{
				description: 'Free labels for scripts.',
				label: 'Tags',
				max: null,
				min: null,
				name: 'tags',
				type: { kind: 'list', element: { kind: 'label' } },
				unit: null
			},
			{
				description: 'A note for the people editing the game.',
				label: 'Note',
				max: null,
				min: null,
				name: 'note',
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
		variants: [
			{ fields: [], label: 'Static', name: 'Static' },
			{ fields: [], label: 'Dynamic', name: 'Dynamic' },
			{ fields: [], label: 'Kinematic', name: 'Kinematic' }
		]
	},
	Shape: {
		kind: 'enum',
		variants: [
			{
				fields: [
					{
						description: "Half the box's size along each axis.",
						label: 'Half extents',
						max: null,
						min: null,
						name: 'half_extents',
						type: { kind: 'vec3' },
						unit: 'metres'
					}
				],
				label: 'Box',
				name: 'Box'
			},
			{
				fields: [
					{
						description: "The sphere's radius.",
						label: 'Radius',
						max: null,
						min: 0,
						name: 'radius',
						type: { kind: 'float' },
						unit: 'metres'
					}
				],
				label: 'Sphere',
				name: 'Sphere'
			},
			{
				fields: [
					{
						description: 'The mesh.',
						label: 'Mesh',
						max: null,
						min: null,
						name: 'mesh',
						type: { kind: 'asset', asset: 'mesh' },
						unit: null
					}
				],
				label: 'Mesh',
				name: 'Mesh'
			}
		]
	},
	LockedAxes: {
		kind: 'struct',
		fields: [
			{
				label: 'X',
				max: null,
				min: null,
				name: 'x',
				type: { kind: 'bool' },
				unit: null
			},
			{
				label: 'Y',
				max: null,
				min: null,
				name: 'y',
				type: { kind: 'bool' },
				unit: null
			},
			{
				label: 'Z',
				max: null,
				min: null,
				name: 'z',
				type: { kind: 'bool' },
				unit: null
			}
		]
	},
	TurnLock: {
		kind: 'struct',
		fields: [
			{
				description: 'Locks turning about X.',
				label: 'X',
				max: null,
				min: null,
				name: 'x',
				type: { kind: 'bool' },
				unit: null
			},
			{
				description: 'Locks turning about Y.',
				label: 'Y',
				max: null,
				min: null,
				name: 'y',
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
		bounce: 0.35,
		friction: 0.6,
		locked_position: { x: false, y: true, z: false },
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

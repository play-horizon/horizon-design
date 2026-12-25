/**
 * What a `PropertyGrid` gives its rows, however deep: the named types, the texts, which values are
 * mixed, the app's editor of its own kinds, the marks at a row's end, and where a change goes. Each row reads it as it
 * renders, so the grid's props stay its single source.
 * @module
 */
import { createContext, type Snippet } from 'svelte';
import type { ComponentProps } from 'svelte';
import type ColorPicker from '../../components/color-picker/ColorPicker.svelte';
import type { Axis } from '../vector3-input/Vector3Input.svelte';
import type { FieldMetadata, NamedTypes, PropertyPath, TypeMetadata } from './metadata';

/**
 * The texts of a `PropertyGrid`, translated by the app. A field's name is its label; a list element's
 * is its list's name, then its own label ("Tags 2").
 */
export interface PropertyGridLabels {
	/** A mixed value's placeholder and marker, where the objects edited together differ: "Mixed". */
	mixed: string;
	/** In a field's tooltip, for a field the game's scripts may change: "Scripts can change it." */
	scriptWritable: string;
	/** In a field's tooltip, for a field scripts only read: "Scripts can only read it." */
	scriptReadOnly: string;
	/** In a field's tooltip, for a field left out of a published game: "Editor only." */
	editorOnly: string;
	/** The symbol written after a number in `unit` (`metresPerSecond`), such as "m/s". */
	unit: (unit: string) => string;
	/** Each axis of a vector or a rotation, its field's name and letter: "X". */
	axes: Record<Axis, string>;
	/** The name of a layer's toggle, from its number (1 to 32), such as `Layer ${layer}`. */
	layer: (layer: number) => string;
	/** The name of an optional field's checkbox, from the field's name, such as `Use ${label}`. */
	set: (label: string) => string;
	/** The name and tooltip of a list's add button, from its name, such as `Add to ${label}`. */
	add: (label: string) => string;
	/** The label of a list's element, from its index (from 0), such as `${index + 1}`. */
	element: (index: number) => string;
	/**
	 * The name and tooltip of an element's remove button, from the list's name and the element's label,
	 * such as `Remove ${element} from ${list}`.
	 */
	remove: (list: string, element: string) => string;
	/** The names of a colour field's controls (`ColorPicker`'s `labels`). */
	color: ComponentProps<typeof ColorPicker>['labels'];
}

/** What the app's `custom` editor receives for a value of its own kinds. */
export interface CustomEditor {
	/** The field the value belongs to (for a list's element, the list's field). */
	field: FieldMetadata;
	/** The value's type: one of the app's kinds, or an optional of one. */
	type: TypeMetadata;
	/** Where the value is. */
	path: PropertyPath;
	/** The value (`null` for an optional left empty). */
	value: unknown;
	/** The control's accessible name, translated: the field's label, then a list element's own. */
	label: string;
	/** Whether the objects edited together hold different values here. */
	mixed: boolean;
	/** Whether the grid is disabled. */
	disabled: boolean;
	/** Commits a new value: the grid's `onValueChangeEnd` at `path`. */
	change: (value: unknown) => void;
}

/** A grid's shared state, as its rows read it. */
export interface PropertyGridContext {
	readonly types: NamedTypes;
	readonly labels: PropertyGridLabels;
	readonly disabled: boolean;
	readonly custom: Snippet<[CustomEditor]> | undefined;
	readonly rowEnd: Snippet<[PropertyPath]> | undefined;
	translate(text: string): string;
	isMixed(path: PropertyPath): boolean;
	/** Reports the value of a drag under way: the grid's `onValueChange`. */
	drag(path: PropertyPath, value: unknown): void;
	/** Commits a value: the grid's `onValueChangeEnd`. */
	change(path: PropertyPath, value: unknown): void;
}

const [getContext, setContext] = createContext<PropertyGridContext>();

/** Gives the rows under the calling `PropertyGrid` its state. */
export function setPropertyGridContext(context: PropertyGridContext): void {
	setContext(context);
}

/** The state of the `PropertyGrid` around the calling row. */
export function propertyGridContext(): PropertyGridContext {
	return getContext();
}

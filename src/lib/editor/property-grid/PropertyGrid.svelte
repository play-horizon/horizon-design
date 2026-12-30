<!--
@component
A game editor's property grid: the fields of a component (or of any struct), each on a row of two
columns, its label and its editor, generated from the schema metadata (`fields`, and `types` for
the structs and enums they name; see `metadata.ts` for the shape and the value of each type). The
grid holds no value of its own: it shows `value` and reports each change once it is finished through
`onValueChangeEnd`, with the path of what changed, for the app to apply (and to put into its
history). While the user drags a number's name or slider, a vector's or a rotation's letter, or a colour's area
or sliders, `onValueChange` reports each value on the way, with the path and the shape
`onValueChangeEnd` then gives the last one, so the app can preview it (a drag let go on the value it
started from, or given up with Escape for a number, a vector or a rotation, commits nothing); the app may write it into
`value` at once or leave `value` as it is until the end. Write each finished change at once: the next
step of a key starts from `value`. A slider goes on showing a number the app didn't take until it loses
the focus.

The grid is as wide as its parent, whatever it holds: a parent as wide as its content needs a width.

Each type has its editor, in the kit's small sizes: a checkbox for a `bool`; a number field for a
`count` (whole, from the field's `min`, 0 by default) and a `float` (in its range, its unit after
it), beside a slider when it has a `min`, and a `max` or a `sliderMax` at most 1,000 over it: the field commits as the focus leaves or on Enter, or as its name, dragged sideways to scrub it (ten
steps at a time with Shift, a tenth with Alt), is let go; a text field for a `string` or a `label`,
committed the same way; a `Vector3Input` for a `vec3`, each axis committed on its own (the path
ends with the axis), and for a `quat`, as Euler angles in degrees (yaw about Y, then pitch about X,
then roll about Z), the whole rotation committed (a mixed rotation shows no angle, and an angle
typed in commits a whole rotation, its other angles taken from `value`); a `ColorPicker` for a
`color`, committed when a drag ends; 32 toggles for `layers`; a select of its variants for an enum, the chosen variant's
fields under it; a struct's fields under its label, indented, or on its row when they are three checkboxes at most
("Locked position: X, Y, Z"); a checkbox that sets or empties an
optional, the inner type's editor beside it or under it; a list's elements under its label, each
with a remove button, and an add button on the list's row. The app's own kinds (an object, an
asset, a document, an image, a text, a type, an encoded value), and optionals of them, are drawn by
the `custom` snippet, with what it needs to edit the value; without it, their rows show their
label only. A new value (an optional set, a list's element, an enum's variant) starts from its
type's default; an optional, a list's element or a variant whose fields have no default (they hold
an object, an asset…) can't be set, added or chosen here (its checkbox is off, the list has no add
button, the variant is off in the select): the app adds them through its own controls.

Removing a list's element gives the focus, which would go with its remove button, to the element that
takes its place, to the last one, or to the add button once none is left, when the app applies the
change during `onValueChangeEnd`; an app that applies it later gives the focus back itself.

Labels, descriptions and variants come from the metadata in the schema's language, shown through
`translate`. A field's label has a tooltip when it has something to say: the label when the column cuts
it short, and the field's description if it has one. It shows under the pointer, and while the field
holds the keyboard's focus. Each row is a group named by its label and described by the description; a list's element and its controls are named
by the list's label too ("Tags 1").
`mixed` says which values differ between the objects edited together: a number, a text and a
select show `labels.mixed` as their placeholder, a checkbox a dash, and other editors show the
first object's value with `labels.mixed` beside the label; a mixed list hides its elements, and
the fields of a mixed enum's or optional's value aren't shown. Under the touch density, every
control is a 48 px target and every row at least 48 px high.

`rowEnd` draws small marks about a value (an avatar, a lock) at the right end of its row, nested
fields and list elements included.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { setPropertyGridContext, type CustomEditor, type PropertyGridLabels } from './context';
	import type { FieldMetadata, NamedTypes, PropertyPath } from './metadata';
	import PropertyRow from './PropertyRow.svelte';

	let {
		class: className = '',
		fields,
		types,
		value,
		labels,
		translate = (text) => text,
		mixed = () => false,
		disabled = false,
		custom,
		rowEnd,
		onValueChange,
		onValueChangeEnd
	}: {
		/** Classes merged onto the grid. */
		class?: string;
		/** The fields shown, in order: a component's or a struct's. */
		fields: readonly FieldMetadata[];
		/** The structs and enums the fields name, by name. */
		types: NamedTypes;
		/**
		 * The value whose fields are shown: each field's value under its `name`. Any object, so a
		 * value typed by an interface (a generated component's type) is passed as it is.
		 */
		value: object;
		/** The grid's texts, translated. */
		labels: PropertyGridLabels;
		/** Translates a label, a description or a variant's label of the metadata. */
		translate?: (text: string) => string;
		/** Whether the objects edited together hold different values at `path`. */
		mixed?: (path: PropertyPath) => boolean;
		/** Shows every value without letting it change. */
		disabled?: boolean;
		/** The editor of the app's own kinds (objects, assets, documents…). */
		custom?: Snippet<[CustomEditor]>;
		/**
		 * Small marks about the value at a path (an avatar, a lock), at the right end of its row,
		 * after its editor: every row has them, a struct's fields and a list's elements included.
		 * They take `text-muted` or a stronger text colour, and a text alternative. A row it draws
		 * nothing for stays as it is without it.
		 *
		 * For marks and their tooltips only, not for controls: the field's own tooltip opens while
		 * anything on its row holds the keyboard's focus.
		 *
		 * The row is the containing block of what a mark positions absolutely, so a
		 * `pointer-events-none absolute inset-0` element fills the whole row, with the rows nested
		 * under it, to outline it. `-inset-0.5` draws it in the gaps between the rows, clear of the
		 * fields' edges.
		 */
		rowEnd?: Snippet<[PropertyPath]>;
		/**
		 * Called with the path and the new value while the user drags it: a number's name or slider, a
		 * vector's or a rotation's letter, a colour's area or sliders. A slider or a colour changed at once (a key, a typed hex) calls it
		 * too, just before `onValueChangeEnd`. A value brought back to the one it started from is
		 * reported here, and calls no `onValueChangeEnd`, as when Escape gives up the drag of a number, a
		 * vector or a rotation (or another value the app set meanwhile, which is reported instead; a mixed
		 * field reports the one in `value`: each object's own is the app's to put back); nor does a drag whose row is removed on the
		 * way, whose preview is the app's to end.
		 */
		onValueChange?: (path: PropertyPath, value: unknown) => void;
		/** Called once with the path and the new value of each change the user finishes. */
		onValueChangeEnd?: (path: PropertyPath, value: unknown) => void;
	} = $props();

	setPropertyGridContext({
		get types() {
			return types;
		},
		get labels() {
			return labels;
		},
		get disabled() {
			return disabled;
		},
		get custom() {
			return custom;
		},
		get rowEnd() {
			return rowEnd;
		},
		translate: (text) => translate(text),
		isMixed: (path) => mixed(path),
		drag: (path, next) => onValueChange?.(path, next),
		change: (path, next) => onValueChangeEnd?.(path, next)
	});
</script>

<div
	data-slot="property-grid"
	class={cn(
		'@container/property-grid isolate grid grid-cols-[minmax(0,3fr)_minmax(0,5fr)] gap-y-1 text-sm quiet-fields touch:gap-y-0',
		className
	)}
>
	{#each fields as field (field.name)}
		<PropertyRow
			{field}
			type={field.type}
			path={[field.name]}
			value={(value as Readonly<Record<string, unknown>>)[field.name]}
			label={translate(field.label)}
			depth={0}
		/>
	{/each}
</div>

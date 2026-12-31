<!--
@component
Edits a 3D vector, `{ x, y, z }`: three number fields side by side (Ark NumberInput), each drawn as
a small field of the kit (`fieldVariants`) that starts with its axis's letter, in the axis colour
(X danger red, Y success green, Z info blue). Dragging the letter sideways scrubs the value by
`step` (the pointer is locked while it drags), and in a field, the up and down arrows step it: both by
ten steps with Shift and a tenth with Alt (a drag by a whole one where `formatOptions` can't write a
tenth of it). Escape gives a drag up, and the value it started from, or another the app set
meanwhile, comes back at once
(a number typed before it and not committed goes with it). The text is formatted in the app's locale with
`formatOptions` once the field loses the focus.

`value` binds; `onValueChange` reports every change of an axis as it happens (while typing, an
arrow press, a scrub), with the axis and whether it is a scrub, so a viewport can follow, and
`onValueCommit` reports the change once, when the letter is let go, when the field loses the focus or
on Enter, for an edit that goes into a history. A change that ends on the value it started from, or
left with a text that isn't a number, commits nothing: `onValueChange` gives that value back, at the
latest as the change would be committed. An
axis whose text isn't a number yet ("-", "") reports nothing while it is typed in. `labels` names each field and its
letter (`x`, `y`, `z`), and `label`, when given, names the group. An axis in `mixed` (several
objects with different values) shows no value and `mixedText` as its placeholder, until it is
typed in or scrubbed, from 0. `readOnly` shows the values as text with no boxes, as `Editable` does, each beside its letter. Under the touch
density, each field is 48 px high.
-->
<script module lang="ts">
	/** A 3D vector. */
	export interface Vector3 {
		x: number;
		y: number;
		z: number;
	}

	/** One of a vector's axes. */
	export type Axis = keyof Vector3;
</script>

<script lang="ts">
	import { cn } from '#lib/utils.js';
	import NumberField from '../number-field/NumberField.svelte';

	let {
		class: className = '',
		value = $bindable({ x: 0, y: 0, z: 0 }),
		labels,
		label,
		step = 0.1,
		min,
		max,
		formatOptions = { maximumFractionDigits: 3, useGrouping: false },
		disabled = false,
		readOnly = false,
		mixed = {},
		mixedText = '',
		onValueChange,
		onValueCommit
	}: {
		/** Classes merged onto the group. */
		class?: string;
		/** The vector (bindable). */
		value?: Vector3;
		/** Each axis's field's accessible name and the letter it starts with, translated: "X". */
		labels: Record<Axis, string>;
		/** The group's accessible name, such as "Position". */
		label?: string;
		/** How much an arrow press, or a move of the pointer that scrubs, changes a value. */
		step?: number;
		/** The lowest value of every axis; a lower one is raised to it once committed. */
		min?: number;
		/** The highest value of every axis; a higher one is lowered to it once committed. */
		max?: number;
		/** How the values are written, as `Intl.NumberFormat`'s options. */
		formatOptions?: Intl.NumberFormatOptions;
		/** Turns every field off. */
		disabled?: boolean;
		/** Shows the values as text with no boxes, without letting them change. */
		readOnly?: boolean;
		/** The axes whose value differs between the objects edited together, shown empty. */
		mixed?: Partial<Record<Axis, boolean>>;
		/** The placeholder of a mixed axis, such as "Mixed". */
		mixedText?: string;
		/**
		 * Called with the vector and the axis on every change, after `value` is updated, and whether
		 * the axis's letter is being dragged: `onValueCommit` then follows as it is let go, unless the
		 * drag came back to the value it started from, was given up with Escape (which reports here
		 * the value put back) or the input was removed meanwhile.
		 */
		onValueChange?: (value: Vector3, axis: Axis, isDragging: boolean) => void;
		/**
		 * Called with the vector and the axis once a change is committed (letter let go, focus leaves,
		 * or Enter).
		 */
		onValueCommit?: (value: Vector3, axis: Axis) => void;
	} = $props();

	const axes: Axis[] = ['x', 'y', 'z'];
	const axisColour: Record<Axis, string> = {
		x: 'text-danger',
		y: 'text-success',
		z: 'text-info'
	};

	function update(axis: Axis, next: number) {
		value = { ...value, [axis]: next };
	}
</script>

<div
	role="group"
	aria-label={label}
	data-slot="vector3-input"
	class={cn('grid min-w-0 grid-cols-3 gap-1', className)}
>
	{#each axes as axis (axis)}
		<NumberField
			value={value[axis]}
			label={labels[axis]}
			scrubber={{ text: labels[axis], class: axisColour[axis] }}
			{step}
			{min}
			{max}
			{formatOptions}
			{disabled}
			{readOnly}
			mixed={mixed[axis] ?? false}
			placeholder={mixedText}
			onValueChange={(next, isDragging) => {
				update(axis, next);
				onValueChange?.(value, axis, isDragging);
			}}
			onValueCommit={(next) => {
				update(axis, next);
				onValueCommit?.(value, axis);
			}}
		/>
	{/each}
</div>

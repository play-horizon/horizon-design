<!--
@component
The editor of one value of a `PropertyGrid` row, for every type drawn on the row itself: a
checkbox, a number field, a text field, a vector, a rotation, a colour, the layers, an enum's
select, or the app's `custom` editor for its own kinds. A struct's and a list's rows, and the
fields of an enum's variant, are `PropertyRow`'s. Every change it commits goes to the grid's
`onChange` with the value's path (a vector's with its axis).
-->
<script lang="ts">
	import { Checkbox } from '../../components/checkbox/index.js';
	import { ColorPicker } from '../../components/color-picker/index.js';
	import { Input } from '../../components/input/index.js';
	import { Select } from '../../components/select/index.js';
	import NumberField from '../number-field/NumberField.svelte';
	import Vector3Input, { type Axis, type Vector3 } from '../vector3-input/Vector3Input.svelte';
	import { propertyGridContext } from './context';
	import LayersField from './LayersField.svelte';
	import type { FieldMetadata, PropertyPath, TypeMetadata } from './metadata';
	import { fromPickerColor, toPickerColor, type RgbaColor } from '../color';
	import {
		eulerFromQuaternion,
		isCustom,
		quaternionFromEuler,
		variantName,
		variantValue,
		type Quaternion
	} from './values';

	let {
		field,
		type,
		path,
		value,
		label
	}: {
		/** The field the value belongs to: its range and unit. */
		field: FieldMetadata;
		/** The value's type. */
		type: TypeMetadata;
		/** Where the value is. */
		path: PropertyPath;
		/** The value. */
		value: unknown;
		/** The control's accessible name, translated. */
		label: string;
	} = $props();

	const grid = propertyGridContext();
	const mixed = $derived(grid.isMixed(path));
	const named = $derived(type.kind === 'named' ? grid.types[type.name] : undefined);
	const axes: Axis[] = ['x', 'y', 'z'];

	function change(next: unknown, at: PropertyPath = path) {
		grid.change(at, next);
	}

	/** Each axis of a vector mixed on its own, or all of them when the whole vector is. */
	function mixedAxes(): Partial<Record<Axis, boolean>> {
		return Object.fromEntries(axes.map((axis) => [axis, mixed || grid.isMixed([...path, axis])]));
	}

	/** A float steps by a hundredth of a range under 10, by a tenth otherwise. */
	const floatStep = $derived(
		field.min !== null && field.max !== null && field.max - field.min < 10 ? 0.01 : 0.1
	);
	const unit = $derived(field.unit === null ? undefined : grid.labels.unit(field.unit));
</script>

{#if isCustom(type)}
	{@render grid.custom?.({
		field,
		type,
		path,
		value,
		label,
		mixed,
		disabled: grid.disabled,
		change: (next) => change(next)
	})}
{:else if type.kind === 'bool'}
	<Checkbox
		size="sm"
		aria-label={label}
		checked={mixed ? 'indeterminate' : value === true}
		disabled={grid.disabled}
		onCheckedChange={(details) => change(details.checked === true)}
	/>
{:else if type.kind === 'count'}
	<NumberField
		value={Number(value)}
		{label}
		step={1}
		min={field.min ?? 0}
		max={field.max ?? 2 ** 32 - 1}
		formatOptions={{ maximumFractionDigits: 0, useGrouping: false }}
		disabled={grid.disabled}
		{mixed}
		placeholder={grid.labels.mixed}
		{unit}
		onValueCommit={(next) => change(next)}
	/>
{:else if type.kind === 'float'}
	<NumberField
		value={Number(value)}
		{label}
		step={floatStep}
		min={field.min ?? undefined}
		max={field.max ?? undefined}
		disabled={grid.disabled}
		{mixed}
		placeholder={grid.labels.mixed}
		{unit}
		onValueCommit={(next) => change(next)}
	/>
{:else if type.kind === 'string' || type.kind === 'label'}
	<Input
		size="sm"
		value={typeof value === 'string' ? value : ''}
		aria-label={label}
		placeholder={mixed ? grid.labels.mixed : undefined}
		disabled={grid.disabled}
		class="text-xs"
		onchange={(event: Event & { currentTarget: HTMLInputElement }) =>
			change(event.currentTarget.value)}
	/>
{:else if type.kind === 'vec3'}
	<Vector3Input
		value={value as Vector3}
		labels={grid.labels.axes}
		disabled={grid.disabled}
		mixed={mixedAxes()}
		mixedText={grid.labels.mixed}
		onValueCommit={(next, axis) => change(next[axis], [...path, axis])}
	/>
{:else if type.kind === 'quat'}
	<Vector3Input
		value={eulerFromQuaternion(value as Quaternion)}
		labels={grid.labels.axes}
		step={1}
		formatOptions={{ maximumFractionDigits: 2, useGrouping: false }}
		disabled={grid.disabled}
		mixed={mixed ? { x: true, y: true, z: true } : {}}
		mixedText={grid.labels.mixed}
		onValueCommit={(next) => change(quaternionFromEuler(next))}
	/>
{:else if type.kind === 'color'}
	<ColorPicker
		value={toPickerColor(value as RgbaColor)}
		labels={grid.labels.color}
		disabled={grid.disabled}
		formats={[]}
		onValueChangeEnd={(details: { value: Parameters<typeof fromPickerColor>[0] }) =>
			change(fromPickerColor(details.value))}
	/>
{:else if type.kind === 'layers'}
	<LayersField
		value={Number(value)}
		layerLabel={grid.labels.layer}
		disabled={grid.disabled}
		onValueCommit={(next) => change(next)}
	/>
{:else if named?.kind === 'enum'}
	{@const variants = named.variants}
	{@const current = mixed ? null : variantName(value)}
	<Select
		size="sm"
		{label}
		hideLabel
		items={variants.map((variant) => ({
			label: grid.translate(variant.label),
			value: variant.name,
			disabled: variantValue(variants, variant, grid.types) === null
		}))}
		value={current === null ? [] : [current]}
		placeholder={grid.labels.mixed}
		disabled={grid.disabled}
		triggerClass="text-xs"
		onValueChange={(details: { value: string[] }) => {
			const chosen = variants.find((variant) => variant.name === details.value[0]);
			const made = chosen && variantValue(variants, chosen, grid.types);
			if (made && chosen.name !== current) change(made.value);
		}}
	/>
{/if}

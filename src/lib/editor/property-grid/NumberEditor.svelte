<!--
@component
The editor of a number in a `PropertyGrid` row: a `NumberField`, and before it a slider when the field
says both ends of its slider's range (its `min`, and the lower of its `sliderMax` and its `max`) and
they are close enough to be worth sliding between (1,000 apart at most; `NumberSlider`). The slider
moves by the field's step; what it passes through goes to the grid's `onValueChange`, and where it
ends to `onValueChangeEnd`. A mixed number has no slider: it would sit at
one object's value.
-->
<script lang="ts">
	import NumberField from '../number-field/NumberField.svelte';
	import { propertyGridContext } from './context';
	import type { FieldMetadata, PropertyPath } from './metadata';
	import NumberSlider from './NumberSlider.svelte';

	let {
		field,
		isWhole,
		path,
		value,
		label
	}: {
		/** The field the number belongs to: its range and unit. */
		field: FieldMetadata;
		/** Whether the number is whole, from 0 (a `count`). */
		isWhole: boolean;
		/** Where the number is. */
		path: PropertyPath;
		/** The number. */
		value: number;
		/** The controls' accessible name, translated. */
		label: string;
	} = $props();

	/** The widest range a slider covers: over it, a pixel would jump by several units. */
	const widestSlide = 1000;

	const grid = propertyGridContext();
	let numberField = $state<NumberField>();

	/** Starts scrubbing the number from a press on its row's label. */
	export function startScrub(event: MouseEvent & { currentTarget: EventTarget & HTMLElement }) {
		numberField?.startScrub(event);
	}

	const mixed = $derived(grid.isMixed(path));
	const unit = $derived(field.unit === null ? undefined : grid.labels.unit(field.unit));
	const range = $derived.by(() => {
		const { min } = field;
		const max = Math.min(field.sliderMax ?? Infinity, field.max ?? Infinity);
		return min !== null && max > min && max - min <= widestSlide ? { min, max } : null;
	});
	/** A number with a fraction steps by a hundredth of a range under 10, by a tenth otherwise. */
	const step = $derived.by(() => {
		if (isWhole) return 1;
		return range && range.max - range.min < 10 ? 0.01 : 0.1;
	});
</script>

<div class="flex min-w-0 items-center gap-2.5">
	{#if range && !mixed}
		<!-- Turning the grid off gives up the slide under way. -->
		{#key grid.disabled}
			<NumberSlider
				{value}
				{label}
				min={range.min}
				max={range.max}
				{step}
				disabled={grid.disabled}
				onSlide={(next) => grid.drag(path, next)}
				onSlideEnd={(next) => grid.change(path, next)}
			/>
		{/key}
	{/if}
	<NumberField
		bind:this={numberField}
		class={range && !mixed ? (unit ? 'w-20 shrink-0' : 'w-16 shrink-0') : 'flex-1'}
		{value}
		{label}
		{step}
		min={field.min ?? (isWhole ? 0 : undefined)}
		max={field.max ?? (isWhole ? 2 ** 32 - 1 : undefined)}
		formatOptions={isWhole ? { maximumFractionDigits: 0, useGrouping: false } : undefined}
		disabled={grid.disabled}
		{mixed}
		placeholder={grid.labels.mixed}
		{unit}
		onValueChange={(next, isDragging) => {
			if (isDragging) grid.drag(path, next);
		}}
		onValueCommit={(next) => grid.change(path, next)}
	/>
</div>

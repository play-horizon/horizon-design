<!--
@component
Edits a colour gradient: its stops, each a point from 0 to 1 and a colour (`GradientStop`, the
colour as `RgbaColor`), the colour changing linearly between two stops. The gradient is drawn as a
bar over a checkerboard (which shows through where it is translucent), and its stops are the thumbs
of a slider over it (Ark Slider), each drawn in its colour: a thumb is dragged along the bar, or
moved with the arrows (by 1 %, 10 % with Page Up and Page Down), and never past its neighbours, so
the stops stay in order, at least 1 % apart. The stop last pressed or focused is the selected one,
ringed in the primary colour: under the bar, its colour (`ColorPicker`, named after the stop) and its point (a number
field, in percent) edit it, and two buttons add a stop (in the middle of the widest gap, in the
colour the gradient has there; opaque white on an empty gradient) and remove the selected one
(Delete on a thumb removes it too).

`value` binds the stops, in order; `onValueChange` reports every change as it happens (a drag, the
colour area under the pointer), and `onValueCommit` each finished one (a drag or a colour change
ended, a stop added or removed, a point typed in), for an edit that goes into a history; a press
or a key that moves nothing, and a colour change that ends where it started, commit nothing.
`selected` binds the index of the selected stop, which an app that makes the editor anew gives back.
Disabled, nothing changes the gradient. `minStops` (1) and `maxStops` bound how many stops there
are. `labels` names the gradient, each stop, the
point field and the buttons, and holds the colour picker's names. In a narrow place, the point and
the buttons go under the colour. Under the touch density, each stop and button is a 48 px target.
-->
<script lang="ts">
	import { Slider } from '@ark-ui/svelte/slider';
	import { tick, type ComponentProps } from 'svelte';
	import MingcuteAddLine from '~icons/mingcute/add-line';
	import MingcuteDelete2Line from '~icons/mingcute/delete-2-line';
	import { cn } from '#lib/utils.js';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { IconButton } from '../../components/icon-button/index.js';
	import { cssColor } from '../color';
	import ColorField from '../ColorField.svelte';
	import NumberField from '../number-field/NumberField.svelte';
	import { ItemKeys } from '../item-keys';
	import { newStopPlace } from '../stops';
	import { colorAt, gradientCss, type GradientStop } from './gradient';

	let {
		class: className = '',
		value = $bindable([]),
		selected = $bindable(0),
		labels,
		minStops = 1,
		maxStops = Infinity,
		disabled = false,
		onValueChange,
		onValueCommit
	}: {
		/** Classes merged onto the editor. */
		class?: string;
		/** The stops, in order of their points (bindable). */
		value?: GradientStop[];
		/** The index of the selected stop; one outside the stops selects the nearest (bindable). */
		selected?: number;
		/** The editor's texts, translated. */
		labels: {
			/** The gradient's name, such as "Colour over life". */
			gradient: string;
			/** The name of a stop's thumb and colour, from its index (from 0), such as `Stop ${index + 1}`. */
			stop: (index: number) => string;
			/** A stop's point as announced, from 0 to 1, such as `${Math.round(at * 100)}%`. */
			stopValue: (at: number) => string;
			/** The selected stop's point field, such as "Position". */
			position: string;
			/** The add button's name and tooltip, such as "Add a stop". */
			add: string;
			/** The remove button's name and tooltip, such as "Remove the stop". */
			remove: string;
			/** The names of the colour field's controls (`ColorPicker`'s `labels`). */
			color: ComponentProps<typeof ColorField>['labels'];
		};
		/** The fewest stops: removing one is refused at this count. */
		minStops?: number;
		/** The most stops: adding one is refused at this count. */
		maxStops?: number;
		/** Shows the gradient without letting it change. */
		disabled?: boolean;
		/** Called with the stops on every change, after `value` is updated. */
		onValueChange?: (value: GradientStop[]) => void;
		/** Called with the stops once a change is finished. */
		onValueCommit?: (value: GradientStop[]) => void;
	} = $props();

	/** The colour of a stop added to an empty gradient. */
	const white = { r: 1, g: 1, b: 1, a: 1 };
	/** The slider's step and the stops' least distance: 1 %. */
	const step = 0.01;

	let editor: HTMLElement | undefined;
	const selectedIndex = $derived(Math.max(0, Math.min(selected, value.length - 1)));
	const selectedStop = $derived(value[selectedIndex]);
	/** What the fields show, which they read once more as the last stop's removal removes them. */
	const shownStop = $derived(selectedStop ?? { at: 0, color: white });
	const place = $derived(value.length < maxStops ? newStopPlace(value, step) : null);

	function update(next: GradientStop[]) {
		value = next;
		onValueChange?.(next);
	}

	function commit(next: GradientStop[] = value) {
		value = next;
		onValueCommit?.(next);
	}

	const keys = new ItemKeys();

	function moveStops(points: number[]): GradientStop[] {
		return value.map((stop, index) => ({ ...stop, at: points[index] ?? stop.at }));
	}

	function setStop(index: number, change: Partial<GradientStop>): GradientStop[] {
		return value.map((stop, other) => (other === index ? { ...stop, ...change } : stop));
	}

	/** The points of the stops when a drag or a key press on the slider started. */
	let pointsBefore: number[] = [];

	function rememberPoints() {
		pointsBefore = value.map((stop) => stop.at);
	}

	/** Commits a finished drag or key press; one that moved nothing commits nothing. */
	function endMove(points: number[]) {
		if (points.length === pointsBefore.length && points.every((at, i) => at === pointsBefore[i])) {
			return;
		}
		commit(moveStops(points));
	}

	/** Adds a stop in the widest gap, in the gradient's colour there (white on an empty one). */
	function add() {
		if (disabled || !place) return;
		const color = value.length > 0 ? colorAt(value, place.at) : white;
		selected = place.index;
		keys.insert(place.index, value.length);
		commit(value.toSpliced(place.index, 0, { at: place.at, color }));
	}

	function remove(index: number) {
		if (disabled || value.length <= minStops) return;
		// The one that takes its place, or the last.
		selected = Math.max(0, Math.min(index, value.length - 2));
		keys.remove(index, value.length);
		commit(value.toSpliced(index, 1));
	}

	/**
	 * Removes the stop whose thumb has the focus, then gives the focus to the thumb of the stop now
	 * selected (the add button when none is left): it would go with the thumb.
	 */
	async function removeFocused(index: number) {
		remove(index);
		await tick();
		editor
			?.querySelector<HTMLElement>(
				value.length > 0
					? '[data-slot=gradient-editor-stop][data-selected]'
					: '[data-slot=gradient-editor-add]'
			)
			?.focus();
	}

	/** The selected stop's point can go up to its neighbours, 1 % short of them. */
	const positionBounds = $derived({
		min: selectedIndex > 0 ? value[selectedIndex - 1].at + step : 0,
		max: selectedIndex < value.length - 1 ? value[selectedIndex + 1].at - step : 1
	});
</script>

<div
	bind:this={editor}
	role="group"
	aria-label={labels.gradient}
	data-slot="gradient-editor"
	class={cn('grid min-w-0 gap-2', className)}
>
	<Slider.Root
		value={value.map((stop) => stop.at)}
		min={0}
		max={1}
		{step}
		largeStep={0.1}
		minStepsBetweenThumbs={1}
		thumbAlignment="center"
		{disabled}
		aria-label={value.map((_, index) => labels.stop(index))}
		getAriaValueText={(details) => labels.stopValue(details.value)}
		onValueChange={(details) => update(moveStops(details.value))}
		onValueChangeEnd={(details) => endMove(details.value)}
		onpointerdowncapture={rememberPoints}
		onkeydowncapture={rememberPoints}
		class="touch-none px-2 select-none data-disabled:opacity-50"
		data-slot="gradient-editor-slider"
	>
		<Slider.Control class="relative flex min-h-6 items-center touch:min-h-touch-target">
			<!-- The checkerboard of two tokens, under the gradient, shows its transparency. -->
			<Slider.Track
				class="relative h-5 w-full overflow-hidden rounded-md border border-border-strong [background:conic-gradient(var(--sunken)_25%,var(--border)_0_50%,var(--sunken)_0_75%,var(--border)_0)_0_0/0.5rem_0.5rem]"
				data-slot="gradient-editor-bar"
			>
				<div class="absolute inset-0" style:background-image={gradientCss(value)}></div>
			</Slider.Track>
			{#each value as stop, index (keys.at(index, value.length))}
				<Slider.Thumb
					{index}
					class={cn(
						'hit-area block h-6 w-3 cursor-grab rounded-sm border-2 border-paper bg-paper shadow-sm active:cursor-grabbing data-disabled:pointer-events-none',
						index === selectedIndex ? 'ring-2 ring-primary-strong' : 'ring-1 ring-border-strong',
						focusRing.control
					)}
					data-slot="gradient-editor-stop"
					data-selected={index === selectedIndex ? '' : undefined}
					onfocus={() => (selected = index)}
					onkeydown={(event: KeyboardEvent) => {
						if (event.key !== 'Delete' && event.key !== 'Backspace') return;
						event.preventDefault();
						removeFocused(index);
					}}
				>
					<!-- The stop's colour, opaque, so a clear stop still shows its hue. -->
					<span
						class="block size-full rounded-xs"
						style:background-color={cssColor({ ...stop.color, a: 1 })}
					></span>
					<Slider.HiddenInput />
				</Slider.Thumb>
			{/each}
		</Slider.Control>
	</Slider.Root>
	<div class="flex min-w-0 flex-wrap items-center gap-1.5" data-slot="gradient-editor-stop-fields">
		{#if selectedStop}
			<!-- Each stop has a field of its own, which keeps the hue of a black or a grey. -->
			{#key keys.at(selectedIndex, value.length)}
				<ColorField
					class="min-w-0 grow basis-32"
					value={shownStop.color}
					label={labels.stop(selectedIndex)}
					labels={labels.color}
					{disabled}
					onDrag={(color) => update(setStop(selectedIndex, { color }))}
					onCommit={(color) => commit(setStop(selectedIndex, { color }))}
				/>
			{/key}
			<NumberField
				class="w-20 shrink-0"
				value={shownStop.at}
				label={labels.position}
				{step}
				min={positionBounds.min}
				max={positionBounds.max}
				formatOptions={{ style: 'percent', maximumFractionDigits: 1 }}
				{disabled}
				onValueCommit={(at) => commit(setStop(selectedIndex, { at }))}
			/>
		{/if}
		<IconButton
			label={labels.add}
			size="sm"
			disabled={disabled || !place}
			class="ml-auto touch:size-touch-target"
			data-slot="gradient-editor-add"
			onclick={add}
		>
			<MingcuteAddLine aria-hidden="true" />
		</IconButton>
		<IconButton
			label={labels.remove}
			size="sm"
			disabled={disabled || value.length <= minStops}
			class="touch:size-touch-target"
			onclick={() => remove(selectedIndex)}
		>
			<MingcuteDelete2Line aria-hidden="true" />
		</IconButton>
	</div>
</div>

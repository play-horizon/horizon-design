<!--
@component
The colour of a `PropertyGrid` row: a small `ColorPicker` over a colour of the kit (`RgbaColor`).
`onDrag` reports each colour on the way, and `onCommit` the finished one.

The picker keeps its own colour while the pointer is held, whatever `value` becomes, since the app may
write each colour back into `value` later than it was reported, and for as long as `value` looks the
same: read back from its channels, a black or a grey has lost the hue chosen for it.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { ColorPicker, type Color } from '../../components/color-picker/index.js';
	import { fromPickerColor, isSameColor, toPickerColor, type RgbaColor } from '../color';

	let {
		value,
		labels,
		opacity,
		disabled,
		onDrag,
		onCommit
	}: {
		/** The colour. */
		value: RgbaColor;
		/** The names of the picker's controls, translated. */
		labels: ComponentProps<typeof ColorPicker>['labels'];
		/** Whether the colour's opacity means something. */
		opacity?: boolean;
		/** Turns the picker off. */
		disabled: boolean;
		/** Called with every change as it happens. */
		onDrag: (value: RgbaColor) => void;
		/** Called with each finished change. */
		onCommit: (value: RgbaColor) => void;
	} = $props();

	// None of these is reactive: they only say how to show a new `value`.
	/** Whether the pointer is held. */
	let isHeld = false;
	/** Whether the held pointer changed the colour, in a change not finished yet. */
	let isDragging = false;
	/** The last colour the picker reported. */
	let reported: Color | null = null;

	/** The colour the picker shows for `value`. */
	function shown(): Color {
		const written = toPickerColor(value);
		if (reported === null) return written;
		return isDragging || isSameColor(fromPickerColor(reported), value) ? reported : written;
	}

	let color = $derived.by(shown);

	/**
	 * Ends the hold, on the window, which hears the pointer after the picker did. A finished change
	 * stays shown until the app writes it; without one, `value` shows again.
	 */
	function letGo() {
		isHeld = false;
		if (!isDragging) return;
		isDragging = false;
		color = shown();
	}
</script>

<svelte:window
	onpointerdowncapture={() => (isHeld = true)}
	onpointerup={letGo}
	onpointercancel={letGo}
/>

<ColorPicker
	size="sm"
	value={color}
	{labels}
	{opacity}
	{disabled}
	formats={[]}
	onValueChange={(details) => {
		reported = details.value;
		isDragging = isHeld;
		onDrag(fromPickerColor(details.value));
	}}
	onValueChangeEnd={(details) => {
		isDragging = false;
		onCommit(fromPickerColor(details.value));
	}}
/>

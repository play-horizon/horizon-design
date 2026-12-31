<!--
@component
The colour field of `PropertyGrid`'s rows and of `GradientEditor`: a small `ColorPicker` over a colour
of the kit (`RgbaColor`). `onDrag` reports each colour on the way, and `onCommit` the finished one.
`label` says which colour it is to assistive technology alone.
Shown for another item's colour, it is created again (`{#key}`), or it could show the first one's hue.

The picker keeps its own colour while the pointer is held, whatever `value` becomes, since the app may
write each colour back into `value` later than it was reported, and for as long as `value` looks the
same: read back from its channels, a black or a grey has lost the hue chosen for it.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { on } from 'svelte/events';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import { ColorPicker, type Color } from '../components/color-picker/index.js';
	import { fromPickerColor, isSameColor, toPickerColor, type RgbaColor } from './color';

	let {
		class: className,
		value,
		label,
		labels,
		opacity,
		disabled,
		onDrag,
		onCommit
	}: {
		/** Classes merged onto the picker. */
		class?: string;
		/** The colour. */
		value: RgbaColor;
		/** Which colour it is, translated: it names the hex fields and the swatch button. */
		label: string;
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

	const environment = useEnvironmentContext();
	$effect(() => {
		const window = environment().getWindow();
		const stopListening = [
			on(window, 'pointerdown', () => (isHeld = true), { capture: true }),
			on(window, 'pointerup', letGo),
			on(window, 'pointercancel', letGo)
		];
		return () => {
			for (const stop of stopListening) stop();
		};
	});
</script>

<ColorPicker
	class={className}
	size="sm"
	value={color}
	{label}
	hideLabel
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

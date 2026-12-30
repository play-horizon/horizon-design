<!--
@component
The slider of a `NumberEditor`, over the number `value` of its app. What it passes through goes to
`onSlide`, and where it is let go, or each step of an arrow key, to `onSlideEnd`, unless that is where
it started from.

A slide under way shows where the user has it, whatever the app writes meanwhile. A finished one stays
where it ended until the app writes a number, so the next step of a key goes on from there; when the
app keeps its own number, the slider goes back to it as it loses the focus.

A number over the slider's end shows at that end, where assistive technology is told the number
itself, and stays as it is until the slider is moved.
-->
<script lang="ts">
	import { on } from 'svelte/events';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import type { SliderFocusChangeDetails, SliderValueChangeDetails } from '@ark-ui/svelte';
	import { Slider } from '../../components/slider/index.js';

	let {
		value,
		label,
		min,
		max,
		step,
		disabled,
		onSlide,
		onSlideEnd
	}: {
		/** The app's number. */
		value: number;
		/** The slider's accessible name, translated. */
		label: string;
		/** The ends of the range. */
		min: number;
		max: number;
		/** What an arrow key moves it by. */
		step: number;
		/** Whether it can't be moved. */
		disabled: boolean;
		/** Called with each number a slide passes through. */
		onSlide: (value: number) => void;
		/** Called with the number a slide ends at, when it isn't the one it started from. */
		onSlideEnd: (value: number) => void;
	} = $props();

	/** Where the slider is between two slides. */
	let resting = $derived(value);
	/** The slide under way: the number it started from, and the one it is at. */
	let slide = $state.raw<{ from: number; to: number } | null>(null);
	/** The last reset of a form of its document, during which Ark tells a change of the slider with no end. */
	let reset: Event | null = null;

	/** Where the slider is, which may be over its end. */
	const at = $derived(slide?.to ?? resting);

	function moveTo({ value: [to] }: SliderValueChangeDetails) {
		const isReset = reset !== null && reset.eventPhase !== Event.NONE;
		// During a drag, it is one more move, which the drag's end follows.
		if (isReset && slide === null) {
			resting = to;
			return;
		}
		slide = { from: slide?.from ?? resting, to };
		onSlide(to);
	}

	function endSlide() {
		if (slide === null) return;
		const { from, to } = slide;
		slide = null;
		if (to === from) {
			resting = value;
			return;
		}
		resting = to;
		onSlideEnd(to);
	}

	/**
	 * Goes back to the app's number as the slider loses the focus, as Ark tells it: at rest or as a slide
	 * is cancelled, never while a pointer holds the slider.
	 */
	function followFocus({ focusedIndex }: SliderFocusChangeDetails) {
		if (focusedIndex !== -1) return;
		slide = null;
		resting = value;
	}

	const environment = useEnvironmentContext();
	// Before Ark's own listener, on the form.
	$effect(() =>
		on(environment().getDocument(), 'reset', (event) => (reset = event), { capture: true })
	);
</script>

<Slider
	class="min-w-0 flex-1"
	{label}
	hideLabel
	value={[Math.min(at, max)]}
	getAriaValueText={() => (at > max ? String(at) : undefined)}
	{min}
	{max}
	{step}
	{disabled}
	onValueChange={moveTo}
	onValueChangeEnd={endSlide}
	onFocusChange={followFocus}
/>

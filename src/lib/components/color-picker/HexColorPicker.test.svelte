<!--
@component
Test fixture of `ColorPicker.test.ts`: a `ColorPicker` whose app stores the colour as 6-digit hex,
which has no hue for a grey or for black, and gives it back at every change.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { parseColor } from '@ark-ui/svelte';
	import ColorPicker from './ColorPicker.svelte';

	let {
		hex,
		...props
	}: {
		/** The first colour. */
		hex: string;
		/** `ColorPicker`'s `labels`. */
		labels: ComponentProps<typeof ColorPicker>['labels'];
		/** `ColorPicker`'s `opacity`. */
		opacity?: boolean;
	} = $props();

	let stored = $derived(hex);
</script>

<ColorPicker
	{...props}
	value={parseColor(stored)}
	onValueChange={(details) => (stored = details.value.toString('hex'))}
/>

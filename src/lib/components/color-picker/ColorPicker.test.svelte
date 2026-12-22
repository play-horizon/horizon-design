<!--
@component
Test fixture of `ColorPicker.test.ts`: a `ColorPicker` inside Ark's `LocaleProvider` set to Arabic,
so its area and sliders run right to left. It takes `ColorPicker`'s props.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import { LocaleProvider } from '@ark-ui/svelte/locale';
	import ColorPicker from './ColorPicker.svelte';

	const props: ComponentProps<typeof ColorPicker> = $props();
</script>

<LocaleProvider locale="ar">
	<ColorPicker {...props} />
</LocaleProvider>

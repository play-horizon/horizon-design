<!--
@component
The scrim of the modal overlays alone (Ark Presence): it darkens the whole page while `open`, with
their colour and their fade. An overlay brings its own: this one is for a window made of several
pages, such as an Electron window of several views, in which an overlay darkens its own page only. That
page tells the others whether it is darkened (`pageScrim.isShown`), and they show this one.

It takes the pointer, so nothing under it is pressed; make what it covers `inert` to keep the keyboard
out too.
-->
<script lang="ts">
	import { Presence } from '@ark-ui/svelte/presence';
	import { cn } from '#lib/utils.js';
	import { scrimClass } from '#lib/overlay/scrim.svelte.js';

	let {
		open,
		class: className = ''
	}: {
		/** Whether the page is darkened. */
		open: boolean;
		/** Classes merged onto the scrim. */
		class?: string;
	} = $props();
</script>

<Presence
	present={open}
	lazyMount
	unmountOnExit
	class={cn(scrimClass, className)}
	data-slot="scrim"
/>

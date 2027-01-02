<!--
@component
The scrim of a modal overlay, rendered with the overlay's own Ark backdrop part (`part`, such as
`Dialog.Backdrop`): it darkens the document the overlay is in, and says so while the overlay is open
(`pageScrim`).
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import type { PolymorphicProps } from '@ark-ui/svelte';
	import { cn } from '#lib/utils.js';
	import { darkensPage, scrimClass } from './scrim.svelte.js';

	let {
		part: Part,
		class: className = '',
		dataSlot
	}: {
		/** The overlay's Ark backdrop part. */
		part: Component<PolymorphicProps<'div'> & { 'data-slot'?: string }>;
		/** Classes merged onto the scrim. */
		class?: string;
		/** Its `data-slot`. */
		dataSlot?: string;
	} = $props();
</script>

<Part data-slot={dataSlot}>
	{#snippet asChild(props)}
		{@const attributes = props()}
		<div
			{...attributes}
			class={cn(scrimClass, className)}
			{@attach attributes['data-state'] === 'open' && !attributes.hidden && darkensPage}
		></div>
	{/snippet}
</Part>

<!--
@component
The tooltip itself, inside an Ark Tooltip root (`Tooltip`'s, or the one a `Sidebar` gives all its
items): a raised label above every layer, carried to the end of the page, which zooms in from its
trigger as it shows and out toward it as it hides. The pointer goes through it to what it covers,
unless Ark's `interactive` is set. Internal to the kit.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Tooltip } from '@ark-ui/svelte/tooltip';
	import OverlayPortal from '#lib/overlay/OverlayPortal.svelte';
	import { cn } from '#lib/utils.js';

	let {
		content,
		class: className = ''
	}: {
		/** The tooltip's text, translated, or a snippet. */
		content: string | Snippet;
		/** Classes merged onto the tooltip. */
		class?: string;
	} = $props();
</script>

<OverlayPortal>
	<!-- The positioner lies over what the tooltip covers until the tooltip has closed, so it would
	     take a press meant for that. The content sets its own `pointer-events`. -->
	<Tooltip.Positioner class="pointer-events-none">
		<!-- Above every layer, the toasts' (Ark's highest z-index) included: a tooltip names the
		     control it shows on, wherever that control sits. -->
		<Tooltip.Content
			class={cn(
				'z-2147483647 origin-(--transform-origin) rounded-lg border border-border bg-raised px-3 py-1.5 text-xs text-fg shadow-lg data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in',
				className
			)}
			data-slot="tooltip-content"
		>
			{#if typeof content === 'string'}
				{content}
			{:else}
				{@render content()}
			{/if}
		</Tooltip.Content>
	</Tooltip.Positioner>
</OverlayPortal>

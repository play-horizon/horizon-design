<!--
@component
The card of `HoverCard` and `HoverCardGroup`, inside Ark's `HoverCard.Root`: portalled, placed by
its trigger, zooming in from it as it opens and out toward it as it closes; `frosted` for a
translucent surface.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { HoverCard } from '@ark-ui/svelte/hover-card';
	import OverlayPortal from '#lib/overlay/OverlayPortal.svelte';
	import { cn } from '#lib/utils.js';

	let {
		children,
		class: className = '',
		frosted
	}: {
		/** The card's content. */
		children?: Snippet;
		/** Classes merged onto the card. */
		class?: string;
		/** A translucent, blurred surface. */
		frosted: boolean;
	} = $props();
</script>

<OverlayPortal>
	<HoverCard.Positioner>
		<HoverCard.Content
			class={cn(
				'z-80 w-72 origin-(--transform-origin) rounded-lg border border-border-strong px-3 py-2.5 text-fg shadow-md inset-shadow-highlight outline-none data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in',
				frosted ? 'frosted' : 'bg-raised',
				className
			)}
			data-slot="hover-card-content"
		>
			{@render children?.()}
		</HoverCard.Content>
	</HoverCard.Positioner>
</OverlayPortal>

<!--
@component
A card that shows on hover or focus of its trigger (Ark HoverCard), such as the docs card of a
function, zooming in from that trigger; `frosted` for a translucent surface. The trigger shows
`trigger`, or an icon alone (`triggerIcon`) named by `triggerLabel`, its accessible name and its
tooltip.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import { HoverCard } from '@ark-ui/svelte';
	import { Portal } from '@ark-ui/svelte/portal';
	import { cn } from '#lib/utils.js';
	import OverlayTrigger from '#lib/overlay/OverlayTrigger.svelte';
	import type { OverlayTriggerContent } from '#lib/overlay/trigger.js';

	let {
		trigger,
		triggerIcon,
		triggerLabel,
		triggerClass = '',
		children,
		contentClass = '',
		frosted = false,
		ids: appIds,
		...rest
	}: OverlayTriggerContent & {
		/** Classes of the trigger button. */
		triggerClass?: string;
		/** The card's content. */
		children?: Snippet;
		/** Classes merged onto the card. */
		contentClass?: string;
		/** A translucent, blurred surface: for overlays above busy content only. */
		frosted?: boolean;
		/** Ark's `ids`, merged with the id the kit gives the trigger, which wins. */
		ids?: ComponentProps<typeof HoverCard.Root>['ids'];
		/** Other props of Ark's `HoverCard.Root`, such as `openDelay` or `positioning`. */
		[key: string]: unknown;
	} = $props();

	// The tooltip and the card share the trigger, so both must know it by the same id.
	const triggerId = $props.id();
</script>

<HoverCard.Root ids={{ ...appIds, trigger: triggerId }} {...rest}>
	<OverlayTrigger
		part={HoverCard.Trigger}
		{triggerId}
		class={triggerClass}
		dataSlot="hover-card-trigger"
		{trigger}
		{triggerIcon}
		{triggerLabel}
	/>
	<Portal>
		<HoverCard.Positioner>
			<HoverCard.Content
				class={cn(
					'z-50 w-72 origin-(--transform-origin) rounded-lg border border-border-strong px-3 py-2.5 text-fg shadow-md inset-shadow-highlight outline-none data-[state=closed]:animate-zoom-out data-[state=open]:animate-zoom-in',
					frosted ? 'frosted' : 'bg-raised',
					contentClass
				)}
				data-slot="hover-card-content"
			>
				{@render children?.()}
			</HoverCard.Content>
		</HoverCard.Positioner>
	</Portal>
</HoverCard.Root>

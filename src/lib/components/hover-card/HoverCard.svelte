<!--
@component
A card that shows on hover or focus of its trigger (Ark HoverCard), such as the docs card of a
function, zooming in from that trigger; `frosted` for a translucent surface. The trigger is a
button showing `trigger`, or an icon alone (`triggerIcon`) named by `triggerLabel`, its accessible
name and its tooltip. To make an element of the app's own the trigger, such as a link that must
stay one (a poster card that leads to its page), the app passes `asTrigger` instead and spreads the
props it receives onto that element: it may be any focusable element, which keeps its own role and
name, and gets no tooltip.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { HoverCard } from '@ark-ui/svelte';
	import { Portal } from '@ark-ui/svelte/portal';
	import { cn } from '#lib/utils.js';
	import OverlayTrigger from '#lib/overlay/OverlayTrigger.svelte';
	import type { OverlayTriggerContent } from '#lib/overlay/trigger.js';

	/**
	 * The trigger: the kit's button, with its content and classes, or the app's own element.
	 */
	type Trigger =
		| (OverlayTriggerContent & {
				/** Classes of the trigger button. */
				triggerClass?: string;
				asTrigger?: never;
		  })
		| {
				/**
				 * The app's own trigger, in place of the button: a focusable element, such as a link,
				 * that spreads the props it receives (its id, the pointer and focus handlers that open
				 * and close the card, and Ark's `data-*` attributes, `data-state` among them), after its
				 * own, so it keeps the id Ark places the card by. Its role and accessible name are its
				 * own, and it gets no tooltip.
				 */
				asTrigger: Snippet<[props: HTMLAttributes<HTMLElement>]>;
				trigger?: never;
				triggerIcon?: never;
				triggerLabel?: never;
				triggerClass?: never;
		  };

	let {
		trigger,
		triggerIcon,
		triggerLabel,
		triggerClass = '',
		asTrigger,
		children,
		contentClass = '',
		frosted = false,
		ids: appIds,
		...rest
	}: Trigger & {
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
	{#if asTrigger}
		<HoverCard.Trigger data-slot="hover-card-trigger">
			{#snippet asChild(getProps)}
				{@render asTrigger(getProps())}
			{/snippet}
		</HoverCard.Trigger>
	{:else}
		<OverlayTrigger
			part={HoverCard.Trigger}
			{triggerId}
			class={triggerClass}
			dataSlot="hover-card-trigger"
			{trigger}
			{triggerIcon}
			{triggerLabel}
		/>
	{/if}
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

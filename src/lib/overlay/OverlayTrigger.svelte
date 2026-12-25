<!--
@component
The button that opens an overlay, rendered with the overlay's own Ark trigger part (`part`, such as
`Dialog.Trigger`): its visible content (`trigger`), or its icon (`triggerIcon`) named by
`triggerLabel`, which is then also its tooltip. The tooltip finds the button by `triggerId`, the id
the overlay gives its trigger through Ark's `ids`. Nothing renders when neither is given. The
overlay's own props are typed by `OverlayTriggerContent`, which requires the label of an icon.
-->
<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import Tooltip from '../components/tooltip/Tooltip.svelte';

	let {
		part: Part,
		triggerId,
		onclick,
		class: className = '',
		dataSlot,
		trigger,
		triggerIcon,
		triggerLabel
	}: {
		/** The trigger's visible content. */
		trigger?: Snippet;
		/** The trigger's icon, shown alone. */
		triggerIcon?: Snippet;
		/** The icon's accessible name and tooltip. */
		triggerLabel?: string;
		/** The overlay's Ark trigger part, such as `Dialog.Trigger`. */
		part: Component<HTMLAttributes<HTMLElement> & { 'data-slot': string }>;
		/** The id the overlay gives its trigger (Ark's `ids.trigger`). */
		triggerId: string;
		/**
		 * Hears a click on the button before the overlay's Ark machine, which leaves alone a click whose
		 * default is prevented.
		 */
		onclick?: (event: MouseEvent) => void;
		/** Classes of the button, such as `buttonVariants(…)`. */
		class?: string;
		/** The button's `data-slot`, such as `dialog-trigger`. */
		dataSlot: string;
	} = $props();
</script>

<!-- The last handler merged runs first: the tooltip closes on a click `onclick` then prevents. -->
{#if triggerIcon && triggerLabel}
	<Tooltip content={triggerLabel} {triggerId}>
		{#snippet trigger(props)}
			<Part
				{...mergeProps({ onclick }, props)}
				aria-label={triggerLabel}
				class={className || undefined}
				data-slot={dataSlot}
			>
				{@render triggerIcon()}
			</Part>
		{/snippet}
	</Tooltip>
{:else if trigger}
	<Part {onclick} class={className || undefined} data-slot={dataSlot}>
		{@render trigger()}
	</Part>
{/if}

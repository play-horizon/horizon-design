<!--
@component
A short label shown on hover or keyboard focus of its trigger (Ark Tooltip). The trigger is a
button holding `children`, styled by `triggerClass`; to put the tooltip on an element of its own,
such as an icon button or another component's trigger, the app passes `trigger` instead and spreads
the props it receives onto that element. Those props carry no `data-scope`, `data-part` or
`data-state`, so another component's trigger keeps its own (a toggle's `on`, a popover trigger's
`open`). Both components also find the element by its id: give the tooltip the id the other
component gives its trigger, `triggerId`, set through that component's `ids` (Ark's `ids` prop). The
tooltip describes its trigger; an icon-only trigger still needs its own `aria-label`. It zooms in
from its trigger as it shows and out toward it as it hides, and hides while its trigger is scrolled
out of sight. It closes as the pointer leaves the trigger, as the keyboard's focus leaves it, on a
press and on Escape. It also closes when the page scrolls, unless its trigger holds the keyboard's
focus (`:focus-visible`, not a click's) as it opens, however it opened: the scroll that brings a
focused trigger into view would close it. `positioning` merges over the kit's options (above the
trigger, hidden out of sight), so the app's `placement` wins.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { Tooltip } from '@ark-ui/svelte/tooltip';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import TooltipContent from './TooltipContent.svelte';
	import {
		TriggerFocus,
		tooltipCloseDelay,
		tooltipOpenDelay,
		tooltipPositioning,
		withoutPartAttributes,
		type TooltipPositioning
	} from './tooltip-behaviour.svelte.js';

	let {
		children,
		trigger,
		triggerClass = '',
		content,
		contentClass = '',
		openDelay = tooltipOpenDelay,
		closeDelay = tooltipCloseDelay,
		triggerId,
		positioning,
		...rest
	}: {
		/** The content of the trigger button. */
		children?: Snippet;
		/**
		 * The app's own trigger, in place of the button: a focusable element that spreads the
		 * props it receives (its events, id and `aria-describedby`).
		 */
		trigger?: Snippet<[props: HTMLAttributes<HTMLElement>]>;
		/** Classes of the trigger button, such as `buttonVariants(…)`. */
		triggerClass?: string;
		/** The tooltip's text, translated, or a snippet: required, a tooltip always says something. */
		content: string | Snippet;
		/** Classes merged onto the tooltip. */
		contentClass?: string;
		/** How long the pointer rests on the trigger before it shows, in milliseconds (200). */
		openDelay?: number;
		/** How long it stays after the pointer leaves, in milliseconds (100). */
		closeDelay?: number;
		/**
		 * The id of the element `trigger` renders, when another component also gives it one (its
		 * trigger's id, set through its `ids`), so both find the same element.
		 */
		triggerId?: string;
		/** Ark's positioning options, over the kit's: above the trigger, hidden while it is out of sight. */
		positioning?: TooltipPositioning;
		/** Other props of Ark's `Tooltip.Root`. */
		[key: string]: unknown;
	} = $props();

	const triggerFocus = new TriggerFocus();
	const focusAttributes = triggerFocus.attributes('trigger');
</script>

<Tooltip.Root
	{openDelay}
	{closeDelay}
	positioning={tooltipPositioning('top', positioning)}
	closeOnScroll={triggerFocus.current === null}
	ids={triggerId ? { trigger: triggerId } : undefined}
	{...rest}
>
	{#if trigger}
		<Tooltip.Trigger data-slot="tooltip-trigger">
			{#snippet asChild(getProps)}
				{@render trigger(withoutPartAttributes(mergeProps(focusAttributes, getProps())))}
			{/snippet}
		</Tooltip.Trigger>
	{:else}
		<Tooltip.Trigger
			type="button"
			class={triggerClass}
			data-slot="tooltip-trigger"
			{...focusAttributes}
		>
			{@render children?.()}
		</Tooltip.Trigger>
	{/if}
	<TooltipContent {content} class={contentClass} />
</Tooltip.Root>

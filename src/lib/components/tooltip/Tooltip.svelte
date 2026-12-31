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
press, as a context menu opens and on Escape. It also closes when the page scrolls, unless its trigger holds the keyboard's
focus (`:focus-visible`, not a click's) as it opens, however it opened: the scroll that brings a
focused trigger into view would close it. `positioning` merges over the kit's options (above the
trigger, hidden out of sight), so the app's `placement` wins.

The trigger renders without the tooltip's code (Ark's tooltip machine and the positioning), which
loads the first time the pointer rests on a trigger or the keyboard focuses one, in one import
shared by every tooltip of the page (`TooltipOnDemand`), or as soon as `open` or `defaultOpen` is
true. A touch never loads it, since a tooltip never opens on one. The tooltip then opens if the
pointer or the focus is still there, as it would have: the open delay usually hides the load.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { useEnvironmentContext } from '@ark-ui/svelte/environment';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import {
		TriggerFocus,
		tooltipCloseDelay,
		tooltipOpenDelay,
		tooltipPositioning,
		withoutPartAttributes,
		type TooltipPositioning
	} from './tooltip-behaviour.svelte.js';
	import { TooltipOnDemand, tooltipMachine } from './tooltip-on-demand.svelte.js';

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

	const generatedId = $props.id();
	const id = $derived(typeof rest.id === 'string' ? rest.id : generatedId);
	const ids = $derived((rest.ids ?? {}) as { trigger?: string | ((value?: string) => string) });
	// The trigger's id: `triggerId`, else the one Ark's `ids` give it, else Ark's own.
	const triggerElementId = $derived(
		triggerId ??
			(typeof ids.trigger === 'function' ? ids.trigger(undefined) : ids.trigger) ??
			`tooltip:${id}:trigger`
	);

	const triggerFocus = new TriggerFocus();
	const focusAttributes = triggerFocus.attributes('trigger');
	const closeOnScroll = $derived(
		typeof rest.closeOnScroll === 'boolean' ? rest.closeOnScroll : triggerFocus.current === null
	);
	const onDemand = new TooltipOnDemand(() => ({
		id,
		triggerId: () => triggerElementId,
		openDelay,
		disabled: rest.disabled === true,
		closeOnPointerDown: (rest.closeOnPointerDown ?? rest.closeOnClick) !== false,
		closeOnClick: rest.closeOnClick !== false,
		closeOnEscape: rest.closeOnEscape !== false,
		closeOnScroll
	}));

	const environment = useEnvironmentContext();
	const root = $derived({
		...rest,
		closeOnScroll,
		id,
		ids: { ...ids, trigger: triggerElementId },
		openDelay: onDemand.openDelay(openDelay),
		closeDelay,
		positioning: tooltipPositioning('top', positioning, () => environment().getDocument())
	});
	const triggerProps = $derived(
		mergeProps(focusAttributes, onDemand.triggerProps(), { 'data-slot': 'tooltip-trigger' })
	);
</script>

{#if trigger}
	{@render trigger(withoutPartAttributes(triggerProps))}
{:else}
	<button type="button" class={triggerClass} {...triggerProps}>
		{@render children?.()}
	</button>
{/if}
{#if onDemand.needed(rest.open === true || rest.defaultOpen === true)}
	{#await tooltipMachine() then TooltipMachine}
		<TooltipMachine
			{root}
			{content}
			{contentClass}
			onstart={(machine) => onDemand.start(machine)}
		/>
	{:catch}
		<!-- The tooltip's code failed to load (the network dropped): it stays closed. -->
	{/await}
{/if}

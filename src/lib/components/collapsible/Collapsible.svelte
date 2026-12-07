<!--
@component
Content that a trigger shows and hides (Ark Collapsible); disabled, the trigger is turned off and
faded. The trigger shows `trigger`, its text (or markup holding it); a trigger that shows only an
icon takes it as `triggerIcon`, with `triggerLabel`, required then, its accessible name and its
tooltip. Without either, there is no trigger, and the app opens it through `open`. The trigger's
text starts at its left edge when it wraps, its icons keep their size, and its focus ring is drawn
2 px outside it, clear of its text.
-->
<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { Collapsible, type CollapsibleOpenChangeDetails } from '@ark-ui/svelte';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { cn } from '#lib/utils.js';
	import Tooltip from '../tooltip/Tooltip.svelte';

	/** What the trigger shows: its text, an icon named by `triggerLabel`, or nothing (no trigger). */
	type TriggerContent =
		| {
				/** The trigger's text, or markup holding it; the trigger carries Ark's `data-state`. */
				trigger?: Snippet;
				triggerIcon?: never;
				triggerLabel?: never;
		  }
		| {
				trigger?: never;
				/** The trigger's icon (with `aria-hidden`), for a trigger that shows nothing else. */
				triggerIcon: Snippet;
				/** The icon-only trigger's accessible name and tooltip, translated. */
				triggerLabel: string;
		  };

	let {
		class: className = '',
		trigger,
		triggerIcon,
		triggerLabel,
		children,
		open = $bindable(),
		onOpenChange,
		disabled = false,
		ids: appIds,
		...rest
	}: TriggerContent & {
		/** Classes merged onto the root. */
		class?: string;
		/** The content shown while open. */
		children?: Snippet;
		/** Whether the content is shown (bindable); unset, Ark's `defaultOpen` gives the first state. */
		open?: boolean;
		/** Called with the new state when the content is shown or hidden. */
		onOpenChange?: (details: CollapsibleOpenChangeDetails) => void;
		/** Turns the trigger off (faded), so the content stays shown or hidden as it is. */
		disabled?: boolean;
		/** Ark's `ids`, merged with the trigger's id the kit gives, which wins. */
		ids?: ComponentProps<typeof Collapsible.Root>['ids'];
		/** Other props of Ark's `Collapsible.Root`, such as `defaultOpen` and `lazyMount`. */
		[key: string]: unknown;
	} = $props();

	const componentId = $props.id();
	// The trigger's id, shared by Ark's collapsible and the tooltip of an icon-only trigger.
	const triggerId = `${componentId}-trigger`;
</script>

{#snippet triggerButton(tooltipProps: HTMLAttributes<HTMLElement>)}
	<!-- Zag only marks the trigger data-disabled: the attribute takes it out of the tab order too. -->
	<Collapsible.Trigger
		{...tooltipProps}
		{disabled}
		aria-label={triggerLabel}
		class={cn(
			'flex items-center gap-2 text-left text-sm font-medium focus-visible:rounded-sm disabled:cursor-not-allowed disabled:opacity-50 touch:min-h-touch-target [&_svg]:shrink-0',
			focusRing.control
		)}
		data-slot="collapsible-trigger"
	>
		{#if triggerIcon}
			{@render triggerIcon()}
		{:else}
			{@render trigger?.()}
		{/if}
	</Collapsible.Trigger>
{/snippet}

<Collapsible.Root
	class={cn('flex flex-col', className)}
	data-slot="collapsible"
	ids={{ ...appIds, trigger: triggerId }}
	{open}
	{disabled}
	onOpenChange={(details) => {
		open = details.open;
		onOpenChange?.(details);
	}}
	{...rest}
>
	{#if triggerLabel}
		<Tooltip content={triggerLabel} {triggerId} trigger={triggerButton} />
	{:else if trigger}
		{@render triggerButton({})}
	{/if}
	<Collapsible.Content
		class="overflow-hidden data-[state=closed]:animate-collapse data-[state=open]:animate-expand"
		data-slot="collapsible-content"
	>
		{@render children?.()}
	</Collapsible.Content>
</Collapsible.Root>

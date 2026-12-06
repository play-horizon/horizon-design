<!--
@component
One section of an `Accordion`: its trigger and its collapsible content. The trigger shows
`trigger`, its text (or a snippet holding it); a trigger that shows only an icon takes it as
`triggerIcon`, with `triggerLabel`, required then, its accessible name and its tooltip. A disabled
section, or a section of a disabled accordion, has a faded trigger. The trigger's focus ring is
drawn 2 px outside it, clear of its text.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { Accordion } from '@ark-ui/svelte';
	import MingcuteDownLine from '~icons/mingcute/down-line';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { cn } from '#lib/utils.js';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import { accordionContext } from './context';

	/** What the trigger shows: its text, or an icon named by `triggerLabel`. */
	type TriggerContent =
		| {
				/** The trigger's text, translated, or a snippet holding it. */
				trigger: string | Snippet;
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
		value,
		trigger,
		triggerIcon,
		triggerLabel,
		children,
		...rest
	}: TriggerContent & {
		/** Classes merged onto the section. */
		class?: string;
		/** The section's id among the accordion's items, the value `Accordion`'s `value` holds. */
		value: string;
		/** The content shown while the section is open. */
		children?: Snippet;
		/** Other props of Ark's `Accordion.Item`, such as `disabled`. */
		[key: string]: unknown;
	} = $props();

	const accordion = accordionContext();
</script>

{#snippet triggerButton(tooltipProps: HTMLAttributes<HTMLElement>)}
	<Accordion.ItemTrigger
		{...tooltipProps}
		aria-label={triggerLabel}
		class={cn(
			'flex w-full items-center justify-between py-4 text-left text-sm font-medium transition-all focus-visible:rounded-sm disabled:cursor-not-allowed disabled:opacity-50',
			focusRing.control
		)}
		data-slot="accordion-trigger"
	>
		{#if triggerIcon}
			{@render triggerIcon()}
		{:else if typeof trigger === 'string'}
			{trigger}
		{:else if trigger}
			{@render trigger()}
		{/if}
		<Accordion.ItemIndicator
			class="shrink-0 transition-transform duration-200 data-[state=open]:rotate-180"
		>
			<MingcuteDownLine class="size-4" aria-hidden="true" />
		</Accordion.ItemIndicator>
	</Accordion.ItemTrigger>
{/snippet}

<Accordion.Item
	{value}
	class={cn('border-b border-border', className)}
	data-slot="accordion-item"
	{...rest}
>
	{#if triggerLabel}
		<Tooltip
			content={triggerLabel}
			triggerId={accordion.triggerId(value)}
			trigger={triggerButton}
		/>
	{:else}
		{@render triggerButton({})}
	{/if}
	<Accordion.ItemContent
		class="overflow-hidden text-sm data-[state=closed]:animate-collapse data-[state=open]:animate-expand"
		data-slot="accordion-content"
	>
		<div class="pt-0 pb-4">
			{@render children?.()}
		</div>
	</Accordion.ItemContent>
</Accordion.Item>

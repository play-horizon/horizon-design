<!--
@component
One option of a `Listbox`: its icon, its label (or what the list's `renderItem` draws) and its
check when it is chosen; or, with `iconOnly`, its icon alone, its label then its name and its
tooltip. It is drawn from Ark's listbox api rather than with Ark's `Listbox.Item`, so moving the
highlight touches the two options it leaves and reaches, not every option of the list
(`OptionProps`).
-->
<script lang="ts" module>
	import { cn } from '#lib/utils.js';
	import { optionStateClasses } from './option-classes.js';

	const optionClass = cn(
		'hit-area relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-fg transition-colors hover:bg-surface data-highlighted:ring-[length:var(--focus-ring-width)] data-highlighted:ring-primary-strong data-highlighted:ring-inset touch:min-h-touch-target touch:min-w-touch-target [&_svg]:size-4 [&_svg]:shrink-0',
		optionStateClasses,
		'data-highlighted:bg-surface'
	);

	const iconOptionClass = cn(
		'hit-area relative flex size-control-md items-center justify-center rounded-lg text-fg-2 transition-colors hover:bg-surface data-highlighted:ring-[length:var(--focus-ring-width)] data-highlighted:ring-primary-strong data-highlighted:ring-inset data-[state=checked]:text-primary-strong [&_svg]:size-4',
		optionStateClasses,
		'data-highlighted:bg-surface'
	);
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useListboxContext } from '@ark-ui/svelte/listbox';
	import { mergeProps } from '@ark-ui/svelte/utils';
	import MingcuteCheckLine from '~icons/mingcute/check-line';
	import Tooltip from '../tooltip/Tooltip.svelte';
	import type { ListboxOption as Item } from './Listbox.svelte';
	import { OptionProps } from './option-props.svelte.js';

	let {
		item,
		iconOnly,
		renderItem
	}: {
		/** The option. */
		item: Item;
		/** Shows its icon alone, its label as its name and tooltip. */
		iconOnly: boolean;
		/** Draws it, instead of its label. */
		renderItem?: Snippet<[Item]>;
	} = $props();

	const parts = new OptionProps(useListboxContext(), () => item);
</script>

{#if iconOnly}
	<!-- Each option is also its tooltip's trigger, so both find it by the same id. Ark keeps the
	     highlighted value after a click and after the list loses the focus; its item state counts the
	     highlight only under keyboard focus, so the tooltip follows that. -->
	<Tooltip
		content={item.label}
		triggerId={parts.option.id ?? undefined}
		open={parts.option['data-highlighted'] !== undefined || undefined}
	>
		{#snippet trigger(tooltipProps)}
			<div
				{...mergeProps(parts.option, tooltipProps)}
				aria-label={item.label}
				class={iconOptionClass}
				data-slot="listbox-item"
			>
				{@render item.icon?.()}
			</div>
		{/snippet}
	</Tooltip>
{:else}
	<div {...parts.option} class={optionClass} data-slot="listbox-item">
		{@render item.icon?.()}
		<span {...parts.text}>
			{#if renderItem}
				{@render renderItem(item)}
			{:else}
				{item.label}
			{/if}
		</span>
		<div {...parts.indicator} class="ml-auto">
			<MingcuteCheckLine class="text-primary-strong" aria-hidden="true" />
		</div>
	</div>
{/if}

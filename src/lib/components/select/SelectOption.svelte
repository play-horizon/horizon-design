<!--
@component
One option of a `Select`'s list: its check when it is chosen, its label, and what the select's
`itemEnd` draws at the end of its row. It is drawn from Ark's select api rather than with Ark's
`Select.Item`, so moving the highlight touches the two options it leaves and reaches, not every
option of the list (`OptionProps`).
-->
<script lang="ts" module>
	import { cn } from '#lib/utils.js';
	import { highlightRing } from '#lib/focus/highlight-ring.js';
	import { optionStateClasses } from '../listbox/option-classes.js';

	const optionClass = cn(
		'relative flex w-full cursor-default items-center rounded-lg py-1.5 pr-8 pl-2 text-sm text-fg transition-colors outline-none touch:min-h-touch-target',
		optionStateClasses,
		highlightRing
	);
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useSelectContext } from '@ark-ui/svelte/select';
	import MingcuteCheckLine from '~icons/mingcute/check-line';
	import { OptionProps } from '../listbox/option-props.svelte.js';
	import type { SelectItem } from './select-item';

	let {
		item,
		textId,
		itemEnd
	}: {
		/** The option. */
		item: SelectItem;
		/** The id of its label's element, which then names the option alone. */
		textId?: string;
		/** Something small at the end of its row. */
		itemEnd?: Snippet<[SelectItem]>;
	} = $props();

	const select = useSelectContext();
	const parts = new OptionProps(select, () => item);
</script>

<div {...parts.option} aria-labelledby={textId} class={optionClass} data-slot="select-item">
	<span class="absolute right-2 flex size-3.5 items-center justify-center">
		<div {...parts.indicator}>
			<MingcuteCheckLine class="size-4 text-primary-strong" aria-hidden="true" />
		</div>
	</span>
	<span {...parts.text} id={textId} class="min-w-0 wrap-break-word">{item.label}</span>
	{#if itemEnd}
		<span
			class="ml-auto flex shrink-0 items-center gap-1 pl-2 empty:hidden"
			data-slot="select-item-end"
		>
			{@render itemEnd(item)}
		</span>
	{/if}
</div>

<!--
@component
One option of a `Combobox`'s list: its label, and its check when it is chosen. It is drawn from
Ark's combobox api rather than with Ark's `Combobox.Item`, so moving the highlight touches the two
options it leaves and reaches, not every option of the list (`OptionProps`).
-->
<script lang="ts" module>
	import { cn } from '#lib/utils.js';
	import { highlightRing } from '#lib/focus/highlight-ring.js';
	import { optionStateClasses } from '../listbox/option-classes.js';

	const optionClass = cn(
		'relative flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-fg transition-colors touch:min-h-touch-target',
		optionStateClasses,
		highlightRing
	);
</script>

<script lang="ts">
	import { useComboboxContext } from '@ark-ui/svelte/combobox';
	import MingcuteCheckLine from '~icons/mingcute/check-line';
	import { OptionProps } from '../listbox/option-props.svelte.js';

	let {
		item
	}: {
		/** The option. */
		item: { label: string; value: string };
	} = $props();

	const parts = new OptionProps(useComboboxContext(), () => item);
</script>

<div {...parts.option} class={optionClass} data-slot="combobox-item">
	<span {...parts.text}>{item.label}</span>
	<div {...parts.indicator} class="ml-auto">
		<MingcuteCheckLine class="size-4 text-primary-strong" aria-hidden="true" />
	</div>
</div>

<!--
@component
The browser's own select, drawn as every field of the kit (`fieldVariants`); `value` binds the
chosen option and `size` sets its height. Name it with a `<label for>` or an `aria-label`, both
passed to the `<select>`; `aria-invalid` turns the border danger. A disabled select is dimmed, its
chevron with it.
The select is a text field for its focus ring: it keeps the ring whenever it has the focus, as a
text field does, so Chromium's ring after a click on it (Chromium takes the select's focus for a
keyboard one) is the look it means to show.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import MingcuteDownLine from '~icons/mingcute/down-line';
	import { cn } from '#lib/utils.js';
	import { fieldVariants } from '../input/field-variants.js';
	import type { FieldSize } from '../input/sizes.js';

	// The chevron sits as far from the end as the text from the start: the size's side padding.
	const chevronInsets: Record<FieldSize, string> = {
		sm: 'right-2',
		md: 'right-2.5',
		lg: 'right-3.5'
	};

	let {
		class: className = '',
		size = 'md',
		value = $bindable(),
		children,
		...rest
	}: {
		/** Classes added to the `<select>`. */
		class?: string;
		/** The height, radius, padding and text size. */
		size?: FieldSize;
		/** The chosen option's value. */
		value?: string;
		/** The `<option>` and `<optgroup>` elements. */
		children?: Snippet;
		/** Other attributes, passed on to the `<select>`. */
		[key: string]: unknown;
	} = $props();
</script>

<div class="relative w-full">
	<select
		class={fieldVariants({ size, className: ['peer appearance-none pr-8', className] })}
		data-slot="native-select"
		bind:value
		{...rest}
	>
		{@render children?.()}
	</select>
	<MingcuteDownLine
		class={cn(
			'pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted peer-disabled:opacity-50',
			chevronInsets[size]
		)}
		aria-hidden="true"
	/>
</div>

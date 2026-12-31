<!--
@component
An `Input` with `InputAddon`s attached to its sides: the parts join into one field, rounded only
at its two ends with the radius of an `Input` of the group's `size`, which the input and the
addons take (their height, text and padding). The group acts as one field: the pointer over it
strengthens every part's border, and the input's focus turns them primary with one soft ring
round the whole group (danger when the input is invalid). A disabled input dims the addons too.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { fieldSizes, type FieldSize } from '../input/sizes.js';
	import { setInputGroupContext } from './context.js';

	let {
		class: className = '',
		size = 'md',
		children,
		...rest
	}: {
		/** Classes merged onto the group. */
		class?: string;
		/** The size of the input and the addons. */
		size?: FieldSize;
		/** The `Input` and its `InputAddon`s, in order. */
		children?: Snippet;
		/** Other attributes of the group. */
		[key: string]: unknown;
	} = $props();

	setInputGroupContext({
		get size() {
			return size;
		}
	});
</script>

<!-- Each part keeps the radius of its size; the group squares the corners where parts meet. The
     states are as specific as `fieldVariants`' own, so the input's focus and invalid borders win
     over the pointer's, as they do on a lone field. -->
<div
	class={cn(
		'flex w-full items-stretch transition-[box-shadow]',
		fieldSizes[size].radius,
		'[&>*:not(:first-child)]:rounded-l-none [&>*:not(:last-child)]:rounded-r-none',
		'hover:[&>*]:border-border-strong has-[input:disabled]:[&>*]:border-border',
		'has-[input:focus-visible]:ring-[length:calc(var(--focus-ring-width)*1.5)] has-[input:focus-visible]:ring-primary/20 has-[input:focus-visible]:[&>*]:border-primary-strong',
		'has-[input[aria-invalid=true]:focus-visible]:ring-danger/20 has-[input[aria-invalid=true]]:[&>*]:border-danger has-[input[aria-invalid=true]:focus-visible]:[&>*]:border-danger',
		'has-[input:disabled]:[&>[data-slot=input-addon]]:opacity-50',
		className
	)}
	data-slot="input-group"
	{...rest}
>
	{@render children?.()}
</div>

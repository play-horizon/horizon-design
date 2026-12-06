<!--
@component
Text or an icon attached to the side of the `Input` in an `InputGroup`, such as `https://`; its
text size and padding follow the group's `size`.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { fieldSizes } from '../input/sizes.js';
	import { inputGroupContext } from './context.js';

	let {
		class: className = '',
		children,
		...rest
	}: {
		/** Classes merged onto the addon. */
		class?: string;
		/** The addon's text or icon; an icon is decorative, so give it `aria-hidden`. */
		children?: Snippet;
		/** Other attributes of the addon. */
		[key: string]: unknown;
	} = $props();

	const group = inputGroupContext();
	const sizing = $derived(fieldSizes[group?.size ?? 'md']);
</script>

<div
	class={cn(
		'flex shrink-0 items-center border border-r-0 border-border bg-hover text-muted last:border-r not-first:last:border-l-0',
		sizing.radius,
		sizing.padding,
		sizing.text,
		className
	)}
	data-slot="input-addon"
	{...rest}
>
	{@render children?.()}
</div>

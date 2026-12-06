<!--
@component
Keeps its content at a fixed width-to-height ratio. Content taller or wider than the frame is
clipped to it (`overflow-hidden`), so a rounded frame rounds its content too; an `overflow-*`
class undoes it.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';

	let {
		ratio = 1,
		class: className = '',
		children,
		...rest
	}: {
		/** The width divided by the height, such as `16 / 9`. */
		ratio?: number;
		/** Classes merged onto the frame. */
		class?: string;
		/** The content, which fills the frame. */
		children?: Snippet;
		/** Other attributes of the frame. */
		[key: string]: unknown;
	} = $props();
</script>

<div
	style="aspect-ratio: {ratio}"
	class={cn('relative overflow-hidden', className)}
	data-slot="aspect-ratio"
	{...rest}
>
	<div class="h-full w-full">
		{@render children?.()}
	</div>
</div>

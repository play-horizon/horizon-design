<!--
@component
One page link of a `Pagination`: a 30 px square (a medium control) for short numbers, as wide as
its number needs for long ones.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Pagination } from '@ark-ui/svelte';
	import { focusRing } from '#lib/focus/focus-ring.js';
	import { cn } from '#lib/utils.js';

	let {
		class: className = '',
		children,
		value,
		...rest
	}: {
		/** Classes added to the link. */
		class?: string;
		/** The link's content, usually the page number. */
		children?: Snippet;
		/** The page the link leads to, from 1. */
		value: number;
		/** Other props of Ark's `Pagination.Item`. */
		[key: string]: unknown;
	} = $props();
</script>

<Pagination.Item
	{value}
	type="page"
	class={cn(
		'hit-area inline-flex h-control-md min-w-control-md items-center justify-center rounded-lg border border-transparent px-1.5 text-sm font-medium tabular-nums transition-colors hover:bg-hover hover:text-fg disabled:pointer-events-none disabled:opacity-50 data-selected:border-transparent data-selected:bg-primary data-selected:text-on-primary',
		focusRing.control,
		className
	)}
	data-slot="pagination-item"
	{...rest}
>
	{@render children?.()}
</Pagination.Item>

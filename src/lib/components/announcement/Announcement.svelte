<!--
@component
A small pill that announces something new: its text, with an optional icon or tag before it
(`start`) and an arrow after it (`end`). It is as wide as its content in any layout, a flex column
or a grid included (`class="w-full"` stretches it), and stays one line, never wider than what holds
it: a long text is cut short with an ellipsis, while `start` and `end` keep their width.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.js';

	let {
		class: className = '',
		start,
		end,
		children,
		...rest
	}: {
		/** Classes merged onto the pill. */
		class?: string;
		/** Before the text: an icon, a tag. */
		start?: Snippet;
		/** After the text, such as an arrow when the pill is inside a link. */
		end?: Snippet;
		/** The announcement's text. */
		children: Snippet;
		/** Other attributes of the pill. */
		[key: string]: unknown;
	} = $props();
</script>

<div
	class={cn(
		'inline-flex h-fit w-fit max-w-full items-center gap-2 rounded-full border border-primary-border bg-primary-subtle px-3 py-1 text-sm whitespace-nowrap text-primary-strong',
		className
	)}
	data-slot="announcement"
	{...rest}
>
	{#if start}
		<span class="flex shrink-0 items-center gap-2" data-slot="announcement-start">
			{@render start()}
		</span>
	{/if}
	<span class="min-w-0 truncate" data-slot="announcement-text">{@render children()}</span>
	{#if end}
		<span class="flex shrink-0 items-center gap-2" data-slot="announcement-end">
			{@render end()}
		</span>
	{/if}
</div>
